/* A confirmed snapshot and local marks form a persistent offline queue.
   Nothing leaves the device in guest mode, including when a lesson loads. */
function startCourseSync(config) {
  if(!['http:','https:'].includes(location.protocol))return;
  const KEY='a101-cloud-v1', GUEST='a101-guest-v1', stash=id=>'a101-device-'+id;
  const model=courseModel(config);
  const {snapshot,materialize,merge,equal,commit}=model;
  function project(raw,session=current()) {
    const data=model.project(raw,session?.positions===1);
    // Older servers reject the entire snapshot if it contains an unknown medal.
    if(session?.signupBadge!==1)delete data['badge/signup'];
    return data;
  }
  const read=k=>JSON.parse(localStorage.getItem(k)||'null');
  // Legacy tabs compare base with the old set of fields. Keep their comparison
  // stable while exposing the full snapshot to the new merge logic.
  function current(){
    const s=read(KEY);
    if(s?.awards)Object.assign(s.base,s.awards);
    if(s?.point && s.positions===1)Object.assign(s.base,s.point);
    return s;
  }
  function sessionJSON(s){
    const base={},awards={},point={};
    for(const [k,v] of Object.entries(s.base)){
      const fields=awardKey(k)?awards:k.startsWith('position/')?point:base;
      fields[k]=v;
    }
    return JSON.stringify({...s,base,awards,point});
  }
  let profile;
  try { profile=current()?.token; } catch { return; }
  let pending=null, running=false, changing=false, conflict=null, retry=0, nextTry=0;
  let ui, timer;
  const refresh=(status,n=0)=>ui?.status(current(),status,n);
  const changed=()=>!equal(project(snapshot()),current().base);
  const lock=fn=>navigator.locks?navigator.locks.request('a101-course-sync',fn):fn();
  const localCount=(a,b)=>new Set([...Object.keys(a),...Object.keys(b)].filter(k=>a[k]!==b[k])).size;

  async function post(url,body,token,keepalive=false) {
    const headers={'Content-Type':'application/json'};
    if(token)headers['X-Course-Session']=token;
    let r,data;
    try {
      r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),keepalive,
        credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
      data=await r.json();
    } catch { throw Error('network'); }
    if(!r.ok||data.ok===false)throw Error(data.error||'unavailable');
    return data;
  }
  function request(op,body={},token) {
    return post(config.url,{op,...body,awards:1,positions:1,signupBadge:1},token,op==='logout');
  }
  function telegram(action,fields={}) {
    return post(config.url.replace(/\/course-sync$/, '/student-access'),{action,...fields},undefined,action==='login-cancel');
  }
  function notify(keys) {
    // Existing course screens already listen for native storage changes in other tabs.
    for(const key of keys) if(key!==KEY)window.dispatchEvent(new StorageEvent('storage',{key}));
  }
  function checkIdentity(expected) {
    if(current()?.token!==expected)throw Error('switched');
  }
  const sessionState=(r,source)=>({
    id:r.id,login:r.login,linked:r.linked,mail:r.mail??source.mail,
    base:r.data,version:r.version,token:source.token,at:Date.now(),paused:false,
    positions:r.positions===1 ? 1 : 0,signupBadge:r.signupBadge===1 ? 1 : 0
  });
  function prepare(r) {
    pending=r;
    const saved=read(stash(r.id));
    const local=project(saved?.raw||snapshot(),r);
    return {account:r.login,local,cloud:r.data,known:!!saved};
  }
  async function cancel() {
    const token=pending?.token;
    pending=null;
    if(token)await request('logout',{},token).catch(()=>{});
  }
  async function connect(which) {
    return lock(async()=>{
      checkIdentity(undefined);
      const r=pending;
      if(!r)throw Error('expired');
      const guest=snapshot(), saved=read(stash(r.id));
      const local=saved?.raw || (which==='cloud'?{}:guest);
      const base=saved?.base||{};
      const data=merge(base,project(local,r),r.data,'local').data;
      // Use the cloud reading position on a new device when it already exists.
      if(!saved && r.data.last) data.last=r.data.last;
      const point='position/'+data.path;
      if(!saved && r.data[point])data[point]=r.data[point];
      const s=sessionState(r,r);
      changing=true;
      try{
        commit(materialize(local,data),{[stash(r.id)]:null,[GUEST]:JSON.stringify(guest),[KEY]:sessionJSON(s)});
      }catch(e){changing=false;throw e;}
      pending=null;
      location.reload();
    });
  }
  function guestAgain(s,erase=false) {
    checkIdentity(s.token);
    const guest=read(GUEST);
    if(!guest)throw Error('storage');
    const copy=erase?null:JSON.stringify({raw:snapshot(),base:s.base});
    changing=true;
    try{commit(guest,{[GUEST]:null,[stash(s.id)]:copy,[KEY]:null});}
    catch(e){changing=false;throw e;}
    location.reload();
  }
  async function leave(erase,password) {
    await lock(async()=>{
      checkIdentity(profile);
      const s=current();
      if(erase)await request('delete',{password},s.token);
      else await request('logout',{},s.token).catch(()=>{});
      guestAgain(s,erase);
    });
  }
  async function pause(paused) {
    await lock(async()=>{
      checkIdentity(profile);
      localStorage.setItem(KEY,sessionJSON({...current(),paused}));
    });
    if(!paused)await sync(true);else refresh('paused');
  }
  async function setting(op,body) {
    const s=current();
    const res=await request(op,body,s?.token);
    if(['confirm','unlink'].includes(op)){
      // Account settings apply even when uploading course marks is paused.
      await lock(async()=>{
        checkIdentity(s.token);
        localStorage.setItem(KEY,sessionJSON({...current(),linked:op==='confirm'}));
      });
    }
    return res;
  }

  async function run(force,choice) {
    let s=current();
    if(!s || s.token!==profile || changing)return;
    if(s.paused){refresh('paused');return;}
    if(conflict&&!choice){refresh('conflict');return;}
    for(let i=0;i<4;i++){
      // An existing session must learn the server version before replacing a snapshot.
      const data=project(snapshot(),s), writing=s.positions!==undefined && !equal(data,s.base);
      const n=localCount(data,s.base);
      if(!force&&!writing && s.positions!==undefined) {refresh('ready');return;}
      if(!navigator.onLine) {refresh('offline',n);return;}
      refresh('busy',n);
      // A stale device receives a full snapshot before the next write.
      const res=writing?await request('write',{version:s.version,data},s.token):await request('read',{},s.token);
      checkIdentity(s.token);
      if(changing || current().paused)return;
      if(res.id && res.id!==s.id)throw Error('switched');
      const raw=snapshot(), now=project(raw,res);
      const base=writing&&!res.conflict?data:s.base;
      const result=merge(base,now,res.data,choice);
      if(result.conflicts.length&&!choice) {
        conflict={local:now,remote:res.data}; refresh('conflict');return;
      }
      conflict=null;
      const next=sessionState({...s,...res,positions:res.positions,signupBadge:res.signupBadge},s);
      const keys=commit(materialize(raw,result.data),{[KEY]:sessionJSON(next)});
      s=next;
      notify(keys);
      retry=nextTry=0;
      if(equal(result.data,res.data)){refresh('ready');return;}
      force=false;
    }
    throw Error('network');
  }
  async function sync(force=false,choice) {
    if(!profile||running||changing)return;
    running=true;
    try { await lock(()=>run(force,choice)); }
    catch(e) {
      if(e.message==='expired' && current()?.token===profile) {
        try{guestAgain(current());}catch{refresh('storage');}
      } else if(e.message==='switched') location.reload();
      else {
        nextTry=Date.now()+Math.min(120000,3000*2**Math.min(6,retry++));
        const s=current();
        let n=0;
        try{if(s)n=localCount(project(snapshot()),s.base);}catch{refresh('storage');return;}
        refresh(e.message==='network'?'offline':e.message==='storage'?'storage':'failed',n);
      }
    } finally { running=false; }
  }
  function onProfile() {
    if(changing)return;
    if(current()?.token!==profile){location.reload();return;}
    if(profile)refresh(current().paused?'paused':conflict?'conflict':changed()?'pending':'ready');
  }
  window.addEventListener('storage',e=>{
    if(e.key==='a101-clear-browser-v1'){
      // Another tab is clearing all local profiles. Don't reopen a lesson and record it again.
      changing=true;
      clearTimeout(timer);
      if(e.newValue===null){
        try {
          sessionStorage.removeItem('a101-program');
          sessionStorage.removeItem('a101-practice-filters');
          sessionStorage.removeItem('a101-team-drafts');
          sessionStorage.removeItem('a101-context-link');
        } catch { /* Tab storage can be disabled. */ }
        if(document.querySelector('main.personal'))location.reload();
        else location.replace('personal.html#local-data');
      }
      return;
    }
    if(e.key===KEY||!e.key)onProfile();
  });
  window.addEventListener('pageshow',e=>{ if(e.persisted)onProfile(); });
  if(document.querySelector('main.personal')){
    window.addEventListener('a101-local-cleared',()=>{
      clearTimeout(timer);
      const token=profile;
      profile=undefined;
      pending=conflict=null;
      ui.status(null);
      // Local erasure also works offline. Only try to revoke this device's session.
      if(token && navigator.onLine)request('logout',{},token).catch(()=>{});
    });
    ui=courseAccount({request,telegram,prepare,cancel,connect,setting,sync,leave,pause,current,changed,
      conflict:()=>conflict});
    profileSharing({
      cardAPI:config.url.replace(/\/course-sync$/, '/collection-card'),
      signedIn:()=>!!profile && profile===current()?.token,
      manage:(op,fields)=>lock(async()=>{
        if(!profile || changing)throw Error('expired');
        checkIdentity(profile);
        const result=await request(op,fields,profile);
        checkIdentity(profile);
        return result;
      })
    });
    onProfile();
  }
  if(!profile)return;
  // Collect after a burst of editing. read-only visits share a one-minute cache.
  function schedule(force=false) {
    clearTimeout(timer);
    timer=setTimeout(()=>sync(force),force?80:1200);
  }
  const tick=()=>{
    if(changing||document.hidden||running||conflict||Date.now()<nextTry)return;
    try{
      const s=current();
      if(!s||s.token!==profile||s.paused)return;
      if(changed())sync();
      else if(ui && Date.now()-s.at>60000 && navigator.onLine) sync(true);
    }catch{refresh('storage');}
  };
  window.addEventListener('online',()=>schedule(true));
  window.addEventListener('offline',()=>{if(current())refresh('offline',localCount(project(snapshot()),current().base));});
  window.addEventListener('a101-progress-change',()=>schedule());
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){onProfile();schedule(true);}else if(!changing)sync();
  });
  for(const name of ['click','change'])document.addEventListener(name,()=>schedule(),{passive:true});
  setInterval(tick,4500);
  schedule(!!ui || current().positions===undefined || Date.now()-current().at>60000);
}
