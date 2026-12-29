// Opt-in integration test. Creates one disposable account and explicitly revokes its links.
const {chromium}=require('playwright');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const base=process.env.A101_TEST_URL||'http://127.0.0.1:8517/';
const service=process.env.A101_SYNC_URL;
assert(service && process.argv.includes('--live'),'Set A101_SYNC_URL and pass --live');
const login='qa_'+randomUUID().replaceAll('-','').slice(0,14),password=randomUUID();
const errors=[];
async function post(op,body={},token='',status=200){
  const res=await fetch(service,{method:'POST',headers:{origin:new URL(base).origin,'content-type':'application/json',
    ...(token?{'x-course-session':token}:{})},body:JSON.stringify({op,awards:1,...body}),signal:AbortSignal.timeout(25000)});
  const result=await res.json();
  assert.equal(res.status,status,op+' '+res.status+' '+(result.error||'unexpected'));
  return result;
}
const shot=async(p,name)=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
    [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name);
  if(process.env.A101_SHOTS)await p.screenshot({path:process.env.A101_SHOTS+'/'+name+'.png'});
};
async function run(){
 const browser=await chromium.launch();
 let token;
 try{
  const owner=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  await owner.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}}));
  const guest=await browser.newPage({viewport:{width:360,height:808},reducedMotion:'reduce'});
  const cards=service.replace(/\/course-sync$/, '/collection-card/');
  let outage=false;
  for(const p of [owner,guest]){
    p.setDefaultTimeout(22000);
    p.on('pageerror',err=>errors.push(err.message));
    await p.route('**/*',r=>{
      const req=r.request();
      if(req.method()==='GET'&&req.url().startsWith(base))return r.continue();
      if(p===owner&&req.method()==='GET'&&req.url().startsWith(cards)){
        if(req.headers()['x-course-session']||req.headers().referer||req.headers().cookie)errors.push('unexpected preview data');
        return outage?r.abort():r.continue();
      }
      if(req.method()==='POST'&&req.url()===service){
        const body=req.postDataJSON();
        if(p===guest && (body.op!=='view-profile'||Object.keys(body).sort().join()!=='key,op'||
           req.headers()['x-course-session']||req.headers().referer))errors.push('unexpected guest data');
        return r.continue();
      }
      errors.push(req.method()+' '+new URL(req.url()).origin);return r.abort();
    });
  }
  const cabinet=base+'personal.html#badges',entry=owner.locator('#profileEntry');
  const btn=k=>owner.locator('[data-paction="'+k+'"]');
  await owner.goto(cabinet);
  await entry.click();await btn('login').waitFor();
  await owner.keyboard.press('Escape');
  await post('publish-profile',{participation:true},'',401);
  const a=await post('signup',{login,password});token=a.token;
  assert.deepEqual(await post('get-profile',{},token),{key:null});
  const badges=['module-da','chapter-da-01','map','path-analyst','survey','consent','first','streak-7','task-1','chapter-ai-03','module-team','chapter-team-06','term'];
  const data={...Object.fromEntries(badges.map(k=>['badge/'+k,1])),'streak-best':9,'mark/da-1-2':1};
  const version=(await post('write',{data,version:0},token)).version;
  await owner.evaluate(({session,badges,version})=>{
    localStorage.setItem('a101-guest-v1','{}');
    localStorage.setItem('a101-cloud-v1',JSON.stringify({...session,base:{},version,at:0,paused:false}));
    localStorage.setItem('a101-badges-v1',JSON.stringify({won:badges,best:9}));
    localStorage.setItem('a101-notes','[]');
  },{session:a,badges,version});
  await owner.reload();
  await owner.waitForFunction(()=>document.querySelector('#syncStatus').textContent.includes('Синхронизировано'));
  await entry.click();
  const participation=owner.locator('#profileParticipation');
  await participation.waitFor();assert.equal(await participation.isChecked(),false);
  const nick=owner.locator('#profileNickname');
  const avatar=id=>owner.locator('input[name="avatar"][value="'+id+'"]');
  assert.equal(await nick.inputValue(),'');
  assert.equal(await avatar('').isChecked(),true);
  assert.equal(await owner.locator('.profile-picks svg').count(),8);
  await shot(owner,'profile-private');
  await btn('publish').click();
  const preview=owner.locator('#profilePreview');
  await preview.waitFor();
  const key=(await preview.getAttribute('href')).split('#')[1];
  assert.ok(/^[a-f0-9-]{36}$/.test(key));
  const read=async k=>post('view-profile',{key:k});
  const first=await read(key);
  assert.deepEqual(Object.keys(first),['badges']);
  assert.ok(first.badges.includes('signup'));
  assert.ok(first.badges.includes('module-team')&&first.badges.includes('chapter-team-06')&&first.badges.includes('module-da')&&!first.badges.includes('consent')&&!first.badges.includes('survey'));
  const published=async k=>{
    await owner.locator('.profile-card img').waitFor();
    const ref=await owner.locator('[data-share-profile]').getAttribute('data-share-profile');
    assert.ok(ref.startsWith('https://analytics-101-awards.butteryhoneysuckle7.chatgpt.site/c/'+k+'?v='));
    assert.match(new URL(ref).search,/^\?v=[0-9a-f]{12}$/);
    await btn('copy').click();
    assert.ok(await owner.evaluate(url=>window.copied===url,ref));
    assert.ok(await owner.locator('.profile-download').evaluate(async a=>{
      const file=await (await fetch(a.href)).blob();
      const img=await createImageBitmap(file);
      return file.type==='image/png'&&img.width===1200&&img.height===630;
    }));
    await owner.locator('[data-share-profile]').click();
    assert.ok(await owner.locator('#shareDialog input').inputValue()===ref);
    const telegram=await owner.locator('#shareDialog a[href^="https://t.me/"]').getAttribute('href');
    assert.ok(new URL(telegram).searchParams.get('url')===ref);
    await owner.keyboard.press('Escape');
    await guest.goto(base+'profile.html#'+k);
    await guest.locator('#publicCollection[data-state=ready]').waitFor();
    assert.ok(!(await guest.locator('body').textContent()).includes(login));
    assert.equal(await guest.evaluate(()=>localStorage.getItem('a101-badges-v1')),null);
  };
  await published(key);
  const links=guest.locator('[data-public-badge]');
  assert.equal(await guest.locator('.profile-owner').count(),0);
  assert.equal(await links.count(),first.badges.length);
  const update=(fields,status,auth=token)=>post('update-profile',{key,nickname:null,avatar:null,...fields},auth,status);
  await update({},401,'');
  for(const payload of [{nickname:'<img onerror=alert()>'},{nickname:'a'.repeat(25)},{avatar:'https://invalid.test'},{avatar:'constructor'}]){
    await update(payload,400);
  }
  assert.deepEqual(await read(key),first);
  await btn('edit').click();
  await nick.fill('a@invalid.test');
  await btn('update').click();
  assert.equal(await nick.getAttribute('aria-invalid'),'true');
  await nick.fill('  Сова   101  ');
  await avatar('owl').check();
  await shot(owner,'profile-identity-editor');
  await btn('update').click();
  await preview.waitFor();
  assert.equal(await preview.getAttribute('href'),'profile.html#'+key);
  const who={nickname:'Сова 101',avatar:'owl'};
  assert.deepEqual(await read(key),{...first,...who});
  await owner.locator('.profile-card img').waitFor();
  assert.ok((await owner.locator('.profile-card img').getAttribute('alt')).includes(who.nickname));
  assert.ok(await owner.locator('.profile-download').isVisible());
  assert.ok((await owner.locator('.profile-card img').getAttribute('alt')).includes(first.badges.length+' из 111'));
  await shot(owner,'profile-identity-settings');
  await guest.reload();
  const publicName=guest.locator('.profile-nickname');
  assert.equal(await publicName.innerText(),who.nickname);
  assert.equal(await guest.locator('.profile-avatar').getAttribute('aria-label'),'Сова');
  await shot(guest,'profile-mobile');
  await guest.setViewportSize({width:1366,height:900});
  await shot(guest,'profile-desktop');
  await btn('edit').click();
  assert.equal(await nick.inputValue(),who.nickname);
  assert.equal(await avatar('owl').isChecked(),true);
  await nick.fill('Ш'.repeat(24));await avatar('panda').check();
  await btn('update').click();await preview.waitFor();
  await guest.setViewportSize({width:320,height:780});
  await guest.reload();
  await guest.evaluate(()=>document.documentElement.dataset.theme='dark');
  assert.equal(await publicName.innerText(),'Ш'.repeat(24));
  await shot(guest,'profile-long');
  await guest.setViewportSize({width:1366,height:900});
  await btn('edit').click();
  await nick.fill('');await avatar('').check();
  await btn('update').click();await preview.waitFor();
  assert.deepEqual(await read(key),first);
  await guest.locator('#profileFilter').selectOption('chapter');
  assert.equal(await guest.locator('[data-public-badge]:visible').count(),3);
  await owner.evaluate(()=>window.CourseBadges.collect('replay'));
  await owner.waitForFunction(()=>JSON.parse(localStorage.getItem('a101-cloud-v1')).awards?.['badge/replay']===1);
  assert.ok((await read(key)).badges.includes('replay'));
  await btn('hide').click();await btn('close').last().waitFor();
  await owner.locator('#profileDialog .btn[data-paction=close]').click();
  await post('view-profile',{key},'',404);
  await guest.reload();await guest.locator('#publicCollection[data-state=closed]').waitFor();
  assert.equal(await links.count(),0);
  await owner.setViewportSize({width:320,height:796});
  await entry.click();await participation.check();
  await nick.fill('Енот-7');await avatar('raccoon').check();
  await shot(owner,'profile-small');
  await btn('publish').click();await preview.waitFor();
  const second=(await preview.getAttribute('href')).split('#')[1];
  assert.ok(second!==key);await post('view-profile',{key},'',404);
  await owner.locator('.profile-card img').waitFor();
  await shot(owner,'profile-card-small');
  await owner.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data;}}));
  await owner.locator('[data-share-profile]').click();
  assert.ok(await owner.evaluate(()=>window.shared.url===document.querySelector('[data-share-profile]').dataset.shareProfile));
  await update({nickname:'Старый'},409);
  assert.equal((await read(second)).nickname,'Енот-7');
  await owner.setViewportSize({width:1110,height:890});
  await published(second);
  assert.equal(await publicName.innerText(),'Енот-7');
  assert.equal(await guest.locator('.profile-avatar').getAttribute('aria-label'),'Енот');
  const visible=(await read(second)).badges;
  assert.ok(['survey','consent','replay'].every(id=>visible.includes(id)));
  assert.equal(await links.count(),visible.length);
  await owner.keyboard.press('Escape');
  outage=true;
  await entry.click();
  await owner.locator('[data-share-profile]:enabled').waitFor();
  assert.ok((await owner.locator('[data-share-profile]').getAttribute('data-share-profile')).endsWith('profile.html#'+second));
  assert.match(await owner.locator('.profile-card').innerText(),/прямую ссылку/);
  assert.deepEqual(errors,[]);
  await post('delete',{password},token);
  token=null;
  await post('view-profile',{key:second},'',404);
  console.log('Private default, nickname, avatars, edit, clear, validation, same link, responsive views, sensitive badges, live updates, revoke, rotate and delete OK');
 } finally{
   try{if(token)await post('delete',{password},token);}
   finally{await browser.close();}
 }
}
run().catch(err=>{console.error(err.message.replaceAll(login,'[test]').replaceAll(password,'[hidden]').replace(/[0-9a-f-]{36,}/g,'[hidden]').slice(0,440),
  err.stack?.split('\n').filter(l=>l.includes('test_public_profile')).slice(-2));process.exitCode=1;});
