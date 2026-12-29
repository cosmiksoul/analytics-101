// Run after a hosted build. Everything, including the course login, stays local.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const site = path.resolve(process.env.A101_SITE || path.join(__dirname, '../site'));
const shots = process.env.A101_REMINDER_SHOTS;
const origin = 'http://127.0.0.1:8517';
const cabinet = origin + '/personal.html';
const link = 'https://t.me/ExampleBot?start=01f37510-94ea-4f85-9e88-120bb86df870';
const token = 'a'.repeat(64);

async function test(browser, width) {
  assert.match(fs.readFileSync(path.join(site,'personal.html'),'utf8'),/id="reminders"/);
  const ctx = await browser.newContext({serviceWorkers:'block', reducedMotion:'reduce',
    viewport:{width,height:820}, locale:'ru-RU', timezoneId:'Europe/Minsk'});
  const calls = [], errors = [];
  const cloud = {id:'sample',login:'reader',version:1,positions:1,data:{}};
  const initial = {linked:true,enabled:false,days:[1,3,5],time:'19:00',timezone:'Europe/Minsk'};
  let settings = {linked:false}, failSave = true, failStatus = true;
  await ctx.route('**/*', async route=>{
    const req=route.request(), url=new URL(req.url());
    if (req.method()==='GET' && url.origin===origin) {
      const file=path.resolve(site,'.'+decodeURIComponent(url.pathname));
      if (file.startsWith(site+path.sep) && fs.statSync(file,{throwIfNoEntry:false})?.isFile())
        return route.fulfill({path:file});
    }
    const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'POST',
      'access-control-allow-headers':'content-type, x-course-session'};
    const reply=(json,status=200)=>route.fulfill({json,status,headers});
    if (req.method()==='OPTIONS') return route.fulfill({status:204,headers});
    if (req.method()==='POST' && url.pathname.endsWith('/course-sync')) {
      const body=req.postDataJSON();
      if (body.op==='signin')return reply({...cloud,token});
      if (body.op==='write') {cloud.data=body.data;cloud.version++;}
      return reply(cloud);
    }
    if (req.method()==='POST' && url.pathname.endsWith('/student-reminders')) {
      const h=await req.allHeaders();
      if (h['x-course-session']!==token || h.cookie || h.authorization || h.referer || url.search)
        errors.push('Unexpected session or request metadata');
      const body=req.postDataJSON();
      calls.push(body);
      switch(body.action) {
        case 'status':
          if (failStatus) {failStatus=false;return route.abort();}
          return reply(settings);
        case 'link': return reply({url:link,expires:new Date(Date.now()+600000).toISOString()});
        case 'confirm':
          if (body.code!=='012345') return reply({error:'code'},400);
          settings=initial;
          break;
        case 'save': {
          if (failSave) {failSave=false;return reply({error:'unavailable'},503);}
          const {action,...schedule}=body;
          settings={linked:true,...schedule};
          break;
        }
        case 'test': break;
        case 'unlink': settings={linked:false};break;
        default: errors.push('Unexpected action');return reply({error:'invalid'},400);
      }
      return reply(settings);
    }
    errors.push(req.method()+' '+url.pathname);
    return route.abort();
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  const el=q=>page.locator(q), button=name=>el('[data-remind="'+name+'"]');
  const dialog=el('#reminderDialog'), entry=el('#reminderEntry');
  const code=el('#reminderForm [name=code]'), error=el('#reminderError');
  const enabled=el('#reminderForm [name=enabled]'), time=el('#reminderForm [name=time]');
  const timezone=el('#reminderForm [name=timezone]');
  const days=el('#reminderForm [name=days]');
  const chosen=()=>days.evaluateAll(fields=>fields.filter(f=>f.checked).map(f=>Number(f.value)));
  const check=async (field,on)=>{
    if (await field.isChecked()!==on) await field.press('Space');
    assert.equal(await field.isChecked(),on);
  };
  async function fit(stage) {
    const fits=await page.evaluate(()=>{
      const dlg=document.querySelector('#reminderDialog[open]');
      const r=dlg?.getBoundingClientRect();
      return document.documentElement.scrollWidth<=innerWidth+1 && (!dlg ||
        (r.left>=-1 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1 &&
        dlg.scrollWidth<=dlg.clientWidth+1));
    });
    if (shots) await page.screenshot({path:path.join(shots,'reminder-'+stage+'-'+width+'.png')});
    assert.ok(fits,stage+' overflow at '+width);
  }
  async function click(name,body) {
    const before=calls.length;
    await button(name).click();
    await el('#reminderForm:not([inert])').waitFor({state:'attached'});
    assert.deepEqual(calls.slice(before),[body||{action:name}]);
  }
  try {
    await page.goto(cabinet);
    await entry.waitFor();
    await fit('cabinet');
    await entry.click();
    await button('login').waitFor();
    await fit('guest');
    await button('login').click();
    await el('#syncDialog[open]').waitFor();
    assert.equal(await dialog.isVisible(),false);
    await el('#syncForm [name=login]').fill(cloud.login);
    await el('#syncForm [name=password]').fill('local-fixture-password');
    const submit=el('#syncForm [type=submit]');
    await submit.click();
    await el('.sync-count').first().waitFor();
    assert.deepEqual(calls,[]);
    // The login reload returns to the pending reminder setup.
    await submit.click();
    await el('#syncStatus').filter({hasText:'Синхронизировано'}).waitFor();
    await button('retry').waitFor();
    await error.filter({hasText:/\S/}).waitFor();
    await click('retry',{action:'status'});
    await button('link').waitFor();
    assert.deepEqual(calls,[{action:'status'},{action:'status'}]);
    await click('link');
    await code.waitFor();
    const telegram=el('#reminderTelegram');
    assert.equal(await telegram.getAttribute('href'),link);
    await fit('pair');
    await code.fill('654321');
    await click('confirm',{action:'confirm',code:'654321'});
    await error.filter({hasText:/\S/}).waitFor();
    await fit('error');
    // Return from Telegram after closing the dialog without requesting a new code.
    await el('#reminderClose').click();
    await page.waitForURL(cabinet);
    const count=calls.length;
    await page.reload();
    await el('#syncStatus').filter({hasText:'Синхронизировано'}).waitFor();
    assert.equal(calls.length,count);
    await entry.click();
    await button('code').click();
    await code.fill('012345');
    await click('confirm',{action:'confirm',code:'012345'});
    await enabled.waitFor();
    assert.equal(await enabled.isChecked(),false);
    await check(enabled,true);
    assert.equal(await days.count(),7);
    for(const field of await days.all()) await check(field,false);
    await button('save').click();
    await error.filter({hasText:/день/}).waitFor();
    assert.ok(!calls.some(c=>c.action==='save'));
    for(const field of await days.all()) await check(field,['2','7'].includes(await field.inputValue()));
    await time.fill('08:45');
    await timezone.selectOption('Europe/Warsaw');
    await time.blur();
    const schedule={action:'save',enabled:true,days:[2,7],time:'08:45',timezone:'Europe/Warsaw'};
    await fit('schedule');
    await click('save',schedule);
    await error.filter({hasText:/\S/}).waitFor();
    assert.equal(await time.inputValue(),schedule.time);
    assert.deepEqual(await chosen(),schedule.days);
    await click('save',schedule);
    await el('#reminderStatus').filter({hasText:/включены/}).waitFor();
    await el('#reminderClose').click();
    await el('course-nav #theme').click();
    await page.goto(cabinet+'#reminders');
    await enabled.waitFor();
    assert.equal(await el('html').getAttribute('data-theme'),'dark');
    assert.equal(await enabled.isChecked(),true);
    assert.deepEqual(await chosen(),schedule.days);
    assert.equal(await time.inputValue(),schedule.time);
    assert.equal(await timezone.inputValue(),schedule.timezone);
    await fit('dark');
    if(width===320) await page.setViewportSize({width,height:568});
    await click('test');
    await el('#reminderStatus').filter({hasText:/отправлена/}).waitFor();
    await page.waitForFunction(()=>{
      const d=document.getElementById('reminderDialog').getBoundingClientRect();
      const s=document.getElementById('reminderStatus').getBoundingClientRect();
      return s.top>=d.top-1 && s.bottom<=d.bottom+1;
    });
    await fit('sent');
    await check(enabled,false);
    await click('save',{...schedule,enabled:false});
    assert.equal(settings.enabled,false);
    await el('#reminderStatus').filter({hasText:/выключены/}).waitFor();
    await button('unlink').click();
    await button('disconnect').waitFor();
    assert.ok(settings.linked);
    await fit('unlink');
    await button('back').click();
    assert.ok(settings.linked);
    await button('unlink').click();
    await click('disconnect',{action:'unlink'});
    await button('link').waitFor();
    assert.deepEqual(settings,{linked:false});
    assert.equal(calls.filter(c=>c.action==='link').length,1);
    assert.equal(calls.filter(c=>c.action==='test').length,1);
    assert.ok(await page.evaluate(()=>!JSON.stringify(localStorage).includes('t.me/ExampleBot')));
    assert.deepEqual(errors,[]);
    console.log(width,'px · guest, account, Telegram link, code, schedule, retry, test, pause and unlink OK');
  } finally {await ctx.close();}
}

module.exports=async browser=>{for(const width of [320,1366])await test(browser,width);};
if(require.main===module)(async()=>{
  const browser=await chromium.launch();
  try {await module.exports(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
