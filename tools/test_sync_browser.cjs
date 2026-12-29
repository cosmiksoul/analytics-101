// Real multi-device test in fresh, disposable Chromium profiles. Never uses the owner's accounts.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const base=process.env.A101_TEST_URL||'http://127.0.0.1:8517/';
const service=process.env.A101_SYNC_URL;
assert(service && process.argv.includes('--live'),'Set A101_SYNC_URL and pass --live');
const login='qa_'+randomUUID().replaceAll('-','').slice(0,14),password=randomUUID();
const errors=[],requests=[];
const timeout=30000;
const id='da-12-1',KEY='a101-cloud-v1';
const AWARDS='a101-badges-v1',CHOICE='a101-stats-choice-v1';
async function open(browser,width) {
  const page=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
  page.setDefaultTimeout(timeout);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const req=route.request(),u=req.url();
    if(u===service){
      if(req.method()==='POST'){
        const {op,data}=req.postDataJSON();
        requests.push({op,data});
      }
      return route.continue();
    }
    return u.startsWith(base)?route.continue():route.abort();
  });
  await page.goto(base+'personal.html');
  await page.locator('#syncEntry').waitFor();
  return page;
}
const el=(p,s)=>p.locator(s);
const field=(p,k)=>el(p,'#syncForm [name="'+k+'"]');
const submit=async p=>{await el(p,'#syncForm [type=submit]').click();await p.waitForFunction(()=>!document.querySelector('#syncForm[aria-busy]'));};
const action=(p,k)=>el(p,'[data-sync="'+k+'"]').click();
const get=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const shot=async(p,name)=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
    [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)));
  if(process.env.A101_SHOTS)await p.screenshot({path:process.env.A101_SHOTS+'/'+name+'.png'});
};
async function signin(p,first) {
  await el(p,'#syncEntry').click();
  if(first)await action(p,'signup');
  await shot(p,first?'signup':'signin');
  await field(p,'login').fill(login);await field(p,'password').fill(password);
  if(first)await field(p,'repeat').fill(password);
  await submit(p);
  assert.equal(await el(p,'#syncError').textContent(),'');
  await el(p,'.sync-count').first().waitFor();
  assert.ok(await get(p,KEY)===null);
  await shot(p,first?'preview1':'preview2');
  await el(p,'#syncForm [type=submit]').click();
  await el(p,'#syncBar').waitFor();
  await p.waitForFunction(()=>document.querySelector('#syncStatus').textContent.includes('Синхронизировано'));
  await shot(p,first?'desktop':'mobile');
}
async function fresh(p){
  await el(p,'#syncNow').click();
  await p.waitForFunction(()=>!document.getElementById('syncNow').disabled);
}
async function waitCloud(p,k,v) {
  await p.waitForFunction(([k,v])=>{
    const s=JSON.parse(localStorage.getItem('a101-cloud-v1'));
    return (s.base[k]??s.awards?.[k]??null)===v;
  },[k,v]);
}
// A sign-up can succeed before the preview was confirmed and the session saved.
// In that case recover only this run's disposable account for cleanup.
async function cleanup(page) {
  const post=(op,token='')=>fetch(service,{method:'POST',
    headers:{origin:new URL(base).origin,'content-type':'application/json',...(token?{'x-course-session':token}:{})},
    body:JSON.stringify({op,password,...(op==='signin'?{login}:{})}),signal:AbortSignal.timeout(timeout)});
  const saved=await get(page,KEY).catch(()=>null);
  const token=saved?.login===login?saved.token:null;
  for(let n=0;n<2;n++) {
    try {
      let candidate=n===0?token:null;
      if(!candidate) {
        const r=await post('signin');
        if(r.status===403 && (await r.json()).error==='credentials')return;
        if(!r.ok)throw Error('Cleanup login returned '+r.status);
        const account=await r.json();
        assert.ok(account.login===login && account.token);
        candidate=account.token;
      }
      const deleted=await post('delete',candidate);
      if(!deleted.ok)throw Error('Cleanup returned '+deleted.status);
      console.log('Test account removed after failure');
      return;
    } catch(e) {if(n===1)throw e;}
  }
}
async function test(){
 const browser=await chromium.launch();
 let a,b,removed=false;
 try{
  a=await open(browser,1280);b=await open(browser,320);
  const today=await a.evaluate(([id,key,choice])=>{
    const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
    set('a101-done',[id]);set('a101-marks',['da-3-2']);set('a101-practice',[id]);
    set('a101-path','analyst');set('a101-path-starts',{analyst:6});
    set('a101-last',{id,section:'idea',path:'analyst',file:'da-12-1-audit-orders',title:'not for upload'});
    set('a101-sql-ok-march',1);set('a101-case-payments',2);set('a101-ltv-ok-forecast',1);
    set('a101-notes',[{key:'test-note-111',id,at:Date.now(),quote:'private quote',text:'private note',section:'idea'}]);
    set('a101-recent',[{id,at:Date.now()}]);set(id+'-answers',{q0:1});
    const now=new Date(),day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
    set(key,{won:['map','survey','consent'],last:day-1,chain:6,best:6});
    localStorage.setItem(choice,'off');
    return day;
  },[id,AWARDS,CHOICE]);
  await a.reload();
  await b.evaluate(()=>localStorage.setItem('a101-marks','["bi-1-1"]'));
  await shot(b,'guest');
  assert.equal(requests.length,0);
  await signin(a,true);
  await waitCloud(a,'done/'+id,1);
  await waitCloud(a,'badge/map',1);
  await waitCloud(a,'badge/signup',1);
  await waitCloud(a,'streak/'+(today-1),6);
  await waitCloud(a,'streak-best',6);
  assert.equal((await get(a,KEY)).base['start/analyst'],6);
  await signin(b,false);
  await waitCloud(b,'mark/bi-1-1',1);
  const restored=await get(b,AWARDS);
  for(const name of ['map','survey','consent','signup'])assert.ok(restored.won.includes(name));
  assert.deepEqual([restored.last,restored.chain,restored.best],[today-1,6,6]);
  assert.equal(await b.evaluate(k=>localStorage.getItem(k),CHOICE),null);
  assert.deepEqual((await get(b,'a101-marks')).sort(),['bi-1-1','da-3-2']);
  for(const k of ['a101-notes','a101-recent',id+'-answers'])assert.equal(await get(b,k),null);
  assert.equal(await get(b,'a101-case-payments'),2);assert.equal(await get(b,'a101-sql-ok-march'),1);
  assert.equal(await get(b,'a101-ltv-ok-forecast'),1);
  assert.equal((await get(b,'a101-last')).file,'da-12-1-audit-orders');
  await fresh(a);
  await a.goto(base+'index.html#progress');
  const download=a.waitForEvent('download');
  await el(a,'#downloadProgress').click();
  const data=JSON.parse(await require('node:fs/promises').readFile(await (await download).path(),'utf8'));
  assert.equal(data.study.starts.analyst,6);
  assert.ok(!JSON.stringify(data).includes((await get(a,KEY)).token));
  await el(a,'#importProgress').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await el(a,'#importPreview').waitFor();
  await a.goto(base+'personal.html');
  await el(a,'#syncBar').waitFor();
  await a.waitForFunction(()=>!document.getElementById('syncNow').disabled);
  await b.context().setOffline(true);
  // Both devices study on the same calendar day and earn different exploration badges.
  await b.evaluate(()=>{
    localStorage.setItem('a101-practice','["da-12-1","da-12-2"]');
    window.CourseBadges.collect('term',true);
  });
  await a.evaluate(()=>{
    localStorage.setItem('a101-marks','["bi-1-1"]');
    window.CourseBadges.collect('replay',true);
  });
  await fresh(a);await waitCloud(a,'mark/da-3-2',null);
  await waitCloud(a,'badge/replay',1);
  await waitCloud(a,'streak/'+today,7);
  await b.context().setOffline(false);
  await waitCloud(b,'mark/da-3-2',null);await waitCloud(b,'task/da-12-2',1);
  await waitCloud(b,'badge/term',1);
  await fresh(a);await waitCloud(a,'task/da-12-2',1);
  for(const p of [a,b]){
    const local=await get(p,AWARDS);
    for(const name of ['map','term','replay','streak-7']){
      await waitCloud(p,'badge/'+name,1);
      assert.ok(local.won.includes(name),name);
    }
    await waitCloud(p,'streak/'+today,7);
    await waitCloud(p,'streak-best',7);
    assert.deepEqual([local.last,local.chain,local.best],[today,7,7]);
    await p.goto(base+'personal.html#badges');
    await el(p,'[data-pin="streak-7"].earned').waitFor();
    assert.equal(await el(p,'[data-pin="streak-14"].earned').count(),0);
    await p.goto(base+'personal.html#overview');
  }
  assert.equal(await a.evaluate(k=>localStorage.getItem(k),CHOICE),'off');
  assert.equal(await b.evaluate(k=>localStorage.getItem(k),CHOICE),null);
  console.log('Badge migration, profile restoration, offline badge union and same-day streak deduplication OK');
  assert.deepEqual(await get(b,'a101-marks'),['bi-1-1']);
  assert.ok(!JSON.stringify(requests).includes('private')&&!JSON.stringify(requests).includes('not for upload'));
  assert.ok(requests.filter(r=>r.op==='write').every(r=>!Object.keys(r.data).some(k=>k!=='badge/note'&&/note|recent|answer|stats-choice|stats-month/.test(k))));
  console.log('Guest, two profiles, all progress types, private fields, offline merge and bookmark deletion OK');
  await b.context().setOffline(true);
  await b.evaluate(()=>localStorage.setItem('a101-path','"bi"'));
  await a.evaluate(()=>localStorage.setItem('a101-path','"product"'));
  await fresh(a);await waitCloud(a,'path','product');
  await b.context().setOffline(false);
  await b.waitForFunction(()=>document.querySelector('#syncNow').innerText.includes('Выбрать'));
  await el(b,'#syncNow').click();
  await action(b,'remote');
  await b.locator('#syncDialog').waitFor({state:'hidden'});
  await waitCloud(b,'path','product');
  assert.equal(await get(b,'a101-path'),'product');
  await a.goto(base+'da-12-3-delivery-decision.html');
  await el(a,'#jn-task').check();
  await waitCloud(a,'task/da-12-3',1);
  await fresh(b);await waitCloud(b,'task/da-12-3',1);
  await a.goto(base+'personal.html');
  await el(a,'#syncBar').waitFor();
  console.log('Two route choices, manual resolution and auto-save from a real lesson OK');
  await el(b,'#syncEntry').click();await shot(b,'settings');
  await action(b,'pause');await b.locator('#syncDialog').waitFor({state:'hidden'});
  assert.ok((await get(b,KEY)).paused);
  await el(b,'#syncEntry').click();await action(b,'resume');
  await b.locator('#syncDialog').waitFor({state:'hidden'});
  await el(b,'#syncEntry').click();await action(b,'leave');
  await Promise.all([b.waitForEvent('load'),el(b,'#syncForm [type=submit]').click()]);
  assert.ok(await get(b,KEY)===null);
  assert.ok(!(await get(b,AWARDS))?.won.includes('map'));
  assert.ok(!(await get(b,AWARDS))?.won.includes('signup'));
  assert.deepEqual(await get(b,'a101-marks'),['bi-1-1']);
  assert.equal(await get(b,'a101-done'),null);
  await el(a,'#syncEntry').click();await action(a,'delete');
  await field(a,'password').fill(password);
  await el(a,'#syncForm [type=checkbox]').check();
  await Promise.all([a.waitForEvent('load'),el(a,'#syncForm [type=submit]').click()]);
  assert.ok(await get(a,KEY)===null);
  removed=true;
  assert.equal((await get(a,AWARDS)).chain,6);
  assert.equal((await get(a,'a101-notes'))[0].text,'private note');
  assert.deepEqual(errors,[]);
  console.log('Pause/resume, sign-out, guest restoration and account deletion OK');
 } finally{
   try {
     if(a && !removed && requests.some(k=>k.op==='signup'))await cleanup(a);
   } finally {await browser.close();}
 }
}
test().catch(e=>{
  const safe=String(e.message).replaceAll(password,'[redacted]').replaceAll(login,'[test user]').replace(/[a-f0-9]{64}/gi,'[session]');
  console.error(safe.slice(0,430),e.stack?.split('\n').filter(l=>l.includes('test_sync_browser')).slice(0,2));
  process.exitCode=1;
});
