// node tools/test_badges.cjs after a full local build. Never contacts the live site.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {chromium}=require('playwright');
const root=path.resolve(process.env.A101_SITE || path.join(__dirname,'../site'));
const base='https://cosmiksoul.github.io/analytics-101/';
const key='a101-badges-v1';
const course=require('../engine/course.json');
const lessons=course.blocks.flatMap(b=>b.topics.flatMap(t=>t.pages)).filter(p=>p.file);
const url=id=>lessons.find(p=>p.id===id).file+'.html';

async function run(browser,width) {
  const ctx=await browser.newContext({viewport:{width,height:820},reducedMotion:'reduce',serviceWorkers:'block'});
  const calls=[],errors=[];
  await ctx.route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith(base) && req.method()==='GET'){
      const dest=path.resolve(root,new URL(req.url()).pathname.slice(new URL(base).pathname.length)||'index.html');
      if(dest.startsWith(root+path.sep)&&fs.existsSync(dest))return r.fulfill({path:dest});
    }
    calls.push(new URL(req.url()).pathname);
    return r.abort();
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  const el=q=>page.locator(q),go=f=>page.goto(base+f);
  const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const read=()=>page.evaluate(()=>window.CourseBadges.collect());
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
  const gallery='personal.html#badges';
  await go(gallery);
  await fit();
  assert.equal((await read()).won.length,0);
  assert.equal(await state(),null);
  const items=(await read()).items;
  assert.equal(items.length,111);
  assert.equal(items.find(b=>b.id==='signup').earned,false);
  assert.equal(new Set(items.map(i=>i.id)).size,items.length);
  assert.equal(items.filter(b=>b.group==='chapter').length,76);
  assert.equal(items.filter(b=>b.group==='module').length,6);
  assert.equal(items.filter(b=>b.group==='path').length,7);
  for(const item of items) {
    const file=path.basename(new URL(item.link,base).pathname);
    assert.ok(fs.existsSync(path.join(root,file)),item.link);
  }
  await el('#pinEarned').check();
  await el('[data-show-all]').click();
  await el('[data-pin=module-da]').click();
  assert.ok((await el('#pinDialog a').getAttribute('href')).includes(url('da-1-1')));
  await fit();
  await page.keyboard.press('Escape');
  assert.equal(await el('#pinDialog[open]').count(),0);
  await el('#pinCategory').selectOption('chapter');
  await fit();
  assert.equal(await el('.pin-tile:visible').count(),76);
  await el('[data-pin=chapter-da-01]').press('Enter');
  await el('#pinDialog a').click();
  assert.ok(page.url().endsWith(url('da-1-1')));
  await el('.term[data-g]').first().focus();
  assert.ok((await state()).won.includes('term'));
  await el('.sc-speed [data-sp="2"]').first().click();
  assert.ok((await state()).won.includes('replay'));
  assert.equal((await state()).chain,0);
  await el('#courseAward button').click();
  await el('.check .choice').first().click();
  assert.equal((await state()).chain,1);
  await el('.end-actions [data-done]').click();
  assert.equal((await state()).chain,1);
  assert.ok((await state()).won.includes('first'));
  await el('#courseAward a').click();
  await el('#pinDialog[open]').waitFor();
  assert.equal(await el('#pinTitle').innerText(),'Первый шаг');
  await page.keyboard.press('Escape');
  const da=lessons.filter(p=>p.id.startsWith('da-')).map(p=>p.id);
  await page.evaluate(a=>{localStorage.setItem('a101-done',JSON.stringify([...a,a[0],'bad-id']))},da.slice(0,-1));
  await page.reload();
  const data=await read();
  assert.equal(data.items.find(b=>b.id==='module-da').now,45);
  assert.equal(data.items.find(b=>b.id==='module-da').earned,false);
  assert.ok(data.won.some(b=>b.id==='chapter-da-01'));
  await page.evaluate(k=>{
    const s=JSON.parse(localStorage.getItem(k));
    s.last-=1;s.chain=6;s.best=6;
    localStorage.setItem(k,JSON.stringify(s));
  },key);
  assert.ok((await read()).won.some(b=>b.id==='streak-3'));
  await go(url(da.at(-1)));
  await el('.end-actions [data-done]').click();
  const earned=await state();
  for(const id of ['module-da','chapter-da-12','path-analyst','streak-7'])assert.ok(earned.won.includes(id),id);
  await el('.end-actions [data-done]').click();
  assert.equal((await state()).chain,7);
  await el('#courseAward a').click();
  await el('#pinDialog[open]').waitFor();
  assert.equal(await el('#pinTitle').innerText(),'Анализ данных');
  await el('#pinDialog [data-pin-next]').click();
  assert.equal(await el('#pinTitle').innerText(),'Аналитик с нуля');
  await el('#pinDialog [data-pin-next]').click();
  assert.equal(await el('#pinTitle').innerText(),'7 дней подряд');
  await el('#pinDialog [data-pin-next]').click();
  assert.equal(await el('#pinDialog [data-pin-next]').count(),0);
  await page.keyboard.press('Escape');
  assert.equal(await el('.pin-module .earned').count(),1);
  // Mark the first 17 lessons. The chapter and medal should both point to the last lesson.
  const team=lessons.filter(p=>p.id.startsWith('team-')).map(p=>p.id);
  assert.equal(team.length,18);
  await page.evaluate(a=>localStorage.setItem('a101-done',JSON.stringify(a)),[...da,...team.slice(0,-1)]);
  await page.reload();
  const partial=(await read()).items.filter(b=>b.mod==='team');
  assert.equal(partial.length,7);
  assert.equal(new Set(partial.map(b=>b.icon)).size,7);
  assert.equal(partial.filter(b=>b.earned).length,5);
  for(const [id,n] of [['chapter-team-06',2],['module-team',17]]) {
    const b=partial.find(b=>b.id===id);
    assert.ok(!b.earned);
    assert.equal(b.now,n);
    assert.equal(b.goal,n+1);
    assert.equal(b.link,url('team-6-3'));
  }
  await el('[data-pin=module-team]').click();
  assert.equal(await el('#pinTitle').innerText(),'Аналитик в команде');
  await el('#pinDialog a').click();
  assert.ok(page.url().endsWith(url('team-6-3')));
  await el('.end-actions [data-done]').click();
  const complete=await state();
  for(const b of partial)assert.ok(complete.won.includes(b.id),b.id);
  await go(gallery);
  assert.equal(await el('.pin-module .earned').count(),2);
  await fit();
  for(const b of partial){
    await go('badge-'+b.id+'.html');
    assert.equal(await el('main h1').innerText(),b.title);
    assert.ok(await el('.emblem.team svg').isVisible());
    const href=await el('.public-actions a').getAttribute('href');
    assert.equal(href,url('team-'+(b.group==='chapter'?Number(b.number):1)+'-1'));
    await fit();
  }
  await go(gallery);
  await page.evaluate(k=>{
    const s=JSON.parse(localStorage.getItem(k));
    s.last-=2;
    localStorage.setItem(k,JSON.stringify(s));
  },key);
  assert.equal((await read()).current,0);
  await go('practice.html#da-1-1');
  await el('input[data-practice="da-1-1"]').check();
  const task=await state();
  assert.equal(task.chain,1);assert.equal(task.best,7);assert.ok(task.won.includes('task-1'));
  await go('map.html');
  await el('.station').first().click();
  assert.ok((await state()).won.includes('map'));
  await go('course.html');
  await el('.survey-dismiss').first().click();
  assert.ok(!(await state()).won.includes('survey'));
  // Successful submission and a server failure are covered by test_survey.cjs.
  await go('privacy.html#statistics');
  await el('#statsChoice [data-choice=off]').click();
  assert.ok(!(await state()).won.includes('consent'));
  await el('#statsChoice [data-choice=on]').click();
  assert.ok((await state()).won.includes('consent'));
  assert.ok(!(await state()).won.includes('signup'));
  await el('#statsChoice [data-choice=off]').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('a101-stats-choice-v1')),'off');
  assert.ok((await state()).won.includes('consent'));
  await el('#courseAward button').click();
  await el('a[href="personal.html#badges"]').filter({hasText:'коллекции'}).click();
  await el('#badges').waitFor();
  assert.ok(page.url().endsWith(gallery));
  await page.evaluate(()=>{
    const {lessons,labs}=window.A101;
    const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
    set('a101-done',Object.keys(lessons));set('a101-practice',Object.keys(lessons));
    for(const k of ['sql','ltv'])for(const id of labs[k])set('a101-'+k+'-ok-'+id,1);
    for(const [k,n] of Object.entries(labs.cases))set('a101-case-'+k,n);
  });
  await page.reload();
  const done=await read();
  for(const section of ['chapter','module','path','practice'])assert.ok(done.items.filter(i=>i.group===section).every(b=>b.earned),section);
  await el('#pinEarned').check();
  assert.equal(await el('.pin-tile:visible').count(),done.won.length);
  await fit();
  await go('personal.html#local-data');
  await el('#clearLocal').click();
  await el('#clearCheck').check();
  await el('#clearConfirm').click();
  await el('#clearStatus').waitFor();
  assert.equal(await state(),null);
  await go('badge-signup.html');
  assert.equal(await el('main h1').innerText(),'Новосёл');
  assert.equal(await el('.public-actions a').getAttribute('href'),'personal.html?auth=signup');
  await fit();
  await go(gallery);
  assert.equal((await read()).won.length,0);
  // Exercise the real account dialog, with all server responses kept in memory.
  const cloud={id:'example',login:'reader',positions:1,signupBadge:1,version:0,data:{}};
  await page.route('**/course-sync',route=>{
    const req=route.request(),headers={'access-control-allow-origin':'*',
      'access-control-allow-methods':'POST','access-control-allow-headers':'content-type, x-course-session'};
    if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
    const {op,login,data}=req.postDataJSON();
    if(op==='signup' && login==='taken')return route.fulfill({headers,status:409,json:{error:'signup'}});
    if(op==='signup')return route.fulfill({headers,json:{...cloud,token:'test-session'}});
    if(op==='logout')return route.fulfill({headers,json:{ok:true}});
    if(op==='view-profile'){
      const badges=Object.keys(cloud.data).filter(k=>k.startsWith('badge/')).map(k=>k.slice(6));
      return route.fulfill({headers,json:{badges}});
    }
    if(op==='write'){cloud.data=data;cloud.version++;}
    return route.fulfill({headers,json:cloud});
  });
  await el('#pinCategory').selectOption('explore');
  await el('[data-pin=signup]').click();
  assert.equal(await el('#pinTitle').innerText(),'Новосёл');
  assert.match(await el('#pinDialog a').innerText(),/Создать аккаунт/);
  await el('#pinDialog a').click();
  const submit=el('#syncForm [type=submit]'),login=el('#syncForm [name=login]');
  await login.fill('taken');
  for(const k of ['password','repeat'])await el('#syncForm [name='+k+']').fill('local-test-only');
  await submit.click();
  await el('#syncError').filter({hasText:'логин недоступен'}).waitFor();
  assert.equal(await state(),null);
  await login.fill(cloud.login);
  await submit.click();
  await el('.sync-count').first().waitFor();
  assert.equal((await read()).won.length,0);
  await submit.click();
  assert.equal(await el('#courseAward b').innerText(),'Новосёл');
  await page.waitForFunction(()=>JSON.parse(localStorage['a101-cloud-v1']||'{}').awards?.['badge/signup']===1);
  assert.deepEqual(cloud.data,{'badge/signup':1});
  assert.deepEqual((await state()).won,['signup']);
  assert.equal((await state()).chain,0);
  await page.reload();
  await go(gallery);
  assert.equal(await el('#courseAward').count(),0);
  assert.equal(await el('[data-pin=signup].earned').count(),1);
  await el('#syncEntry').click();
  await el('[data-sync=leave]').click();
  await Promise.all([page.waitForEvent('load'),submit.click()]);
  assert.equal(await el('#syncEntry span').innerText(),'Войти');
  assert.equal((await read()).won.length,0);
  await go('profile.html#01234567-1234-4123-8123-0123456789ab');
  assert.equal(await el('#profileCount').innerText(),'Собрано 1 из 111');
  await el('[data-public-badge=signup]').click();
  assert.equal(await el('main h1').innerText(),'Новосёл');
  await go(gallery);
  assert.equal((await read()).won.length,0);
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw Error('blocked')}}));
  await page.reload();
  await el('#meWarning').waitFor();
  assert.equal((await read()).won.length,0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(calls,[]);
  await ctx.close();
  console.log(width,'px ·',items.length,'наград, прогресс, серии, регистрация, добровольное участие, сброс и запрет хранения OK');
}

(async()=>{
  const storage=new Map([['a101-badges-v1','{"won":["consent","survey"],"chain":7}']]);
  const localStorage={get length(){return storage.size},key:i=>[...storage.keys()][i],getItem:k=>storage.get(k)||null};
  const helpers=fs.readFileSync(path.resolve(__dirname,'../supabase/functions/course-sync/awards.js'),'utf8').replaceAll('export function ', 'function ');
  const factory=vm.runInNewContext(helpers+'\n'+fs.readFileSync(path.resolve(__dirname,'../engine/sync/model.js'),'utf8')+'\ncourseModel',{localStorage});
  const m=factory({files:{},paths:{},labs:{sql:[],ltv:[],cases:{}}});
  assert.ok(m.snapshot()[key]);
  assert.deepEqual({...m.project(m.snapshot())},{'badge/consent':1,'badge/survey':1});
  const b=await chromium.launch();
  try {for(const w of [320,1366])await run(b,w)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
