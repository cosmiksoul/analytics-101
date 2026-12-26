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
  assert.equal(await get(p,KEY),null);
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
  await p.waitForFunction(([k,v])=> (JSON.parse(localStorage.getItem('a101-cloud-v1')).base[k]??null)===v,[k,v]);
}
async function test(){
 const browser=await chromium.launch();
 let a,b,created=false;
 try{
  a=await open(browser,1280);b=await open(browser,320);
  await a.evaluate(id=>{
    const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
    set('a101-done',[id]);set('a101-marks',['da-3-2']);set('a101-practice',[id]);
    set('a101-path','analyst');set('a101-path-starts',{analyst:6});
    set('a101-last',{id,section:'idea',path:'analyst',file:'da-12-1-audit-orders',title:'not for upload'});
    set('a101-sql-ok-march',1);set('a101-case-payments',2);set('a101-ltv-ok-forecast',1);
    set('a101-notes',[{key:'test-note-111',id,at:Date.now(),quote:'private quote',text:'private note',section:'idea'}]);
    set('a101-recent',[{id,at:Date.now()}]);set(id+'-answers',{q0:1});
  },id);
  await a.reload();
  await b.evaluate(()=>localStorage.setItem('a101-marks','["bi-1-1"]'));
  await shot(b,'guest');
  assert.equal(requests.length,0);
  await signin(a,true);created=true;
  await waitCloud(a,'done/'+id,1);
  assert.equal((await get(a,KEY)).base['start/analyst'],6);
  await signin(b,false);
  await waitCloud(b,'mark/bi-1-1',1);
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
  await b.evaluate(()=>localStorage.setItem('a101-practice','["da-12-1","da-12-2"]'));
  await a.evaluate(()=>localStorage.setItem('a101-marks','["bi-1-1"]'));
  await fresh(a);await waitCloud(a,'mark/da-3-2',null);
  await b.context().setOffline(false);
  await waitCloud(b,'mark/da-3-2',null);await waitCloud(b,'task/da-12-2',1);
  await fresh(a);await waitCloud(a,'task/da-12-2',1);
  assert.deepEqual(await get(b,'a101-marks'),['bi-1-1']);
  assert.ok(!JSON.stringify(requests).includes('private')&&!JSON.stringify(requests).includes('not for upload'));
  assert.ok(requests.filter(r=>r.op==='write').every(r=>!Object.keys(r.data).some(k=>/note|recent|answer/.test(k))));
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
  assert.equal(await get(b,KEY),null);
  assert.deepEqual(await get(b,'a101-marks'),['bi-1-1']);
  assert.equal(await get(b,'a101-done'),null);
  await el(a,'#syncEntry').click();await action(a,'delete');
  await field(a,'password').fill(password);
  await el(a,'#syncForm [type=checkbox]').check();
  await Promise.all([a.waitForEvent('load'),el(a,'#syncForm [type=submit]').click()]);
  assert.equal(await get(a,KEY),null);
  created=false;
  assert.equal((await get(a,'a101-notes'))[0].text,'private note');
  assert.deepEqual(errors,[]);
  console.log('Pause/resume, sign-out, guest restoration and account deletion OK');
 } finally{
   if(a && (created||requests.some(k=>k.op==='signup'))){
     const u=await get(a,KEY).catch(()=>null);
     if(u?.login===login) {
       const r=await fetch(service,{method:'POST',headers:{origin:new URL(base).origin,'content-type':'application/json','x-course-session':u.token},body:JSON.stringify({op:'delete',password})});
       console.log('Test account cleanup:',r.status);
     }
   }
   await browser.close();
 }
}
test().catch(e=>{console.error(e.message.slice(0,430),e.stack?.split('\n').filter(l=>l.includes('test_sync_browser')).slice(0,2));process.exitCode=1;});
