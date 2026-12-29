// Real site origin, isolated Chromium. Stats requests never reach Supabase, even in live mode.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const site = path.resolve(__dirname, '../site');
const base = 'https://cosmiksoul.github.io/analytics-101/';
const live = process.env.A101_TEST_URL;
const endpoint = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-stats';
const lessons = require('../engine/course.json').blocks.flatMap(b=>b.topics.flatMap(t=>t.pages)).filter(p=>p.file);
const url = id => lessons.find(p=>p.id===id).file + '.html';
const choice = 'a101-stats-choice-v1', month = 'a101-stats-month-v1';
async function test(browser, width) {
  const ctx = await browser.newContext({viewport:{width,height:820},reducedMotion:'reduce',serviceWorkers:'block'});
  const calls = [], errors = [];
  let offline=false;
  await ctx.route('**/*',async r=>{
    const req=r.request(), u = new URL(req.url());
    if (u.href.startsWith(base) && req.method()==='GET') {
      if (live) return r.continue();
      const f=path.resolve(site,u.pathname.slice(new URL(base).pathname.length)||'index.html');
      if(f.startsWith(site+path.sep) && fs.existsSync(f))return r.fulfill({path:f});
    }
    if (req.url()===endpoint && req.method()==='POST') {
      const headers = await req.allHeaders();
      if(headers.cookie || headers.authorization || headers['x-course-session'] || headers.referer ||
        !headers.apikey?.startsWith('sb_publishable_'))
        errors.push('Неверные заголовки');
      calls.push(req.postDataJSON());
      if(offline)return r.abort();
      return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':new URL(base).origin}});
    }
    errors.push(req.method()+' '+u.origin+u.pathname);
    return r.abort();
  });
  const p = await ctx.newPage();
  ctx.on('weberror', err=>errors.push(err.error().message));
  p.setDefaultTimeout(live?20000:7500);
  const el=q=>p.locator(q), go=f=>p.goto(base+f);
  const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
  const stored=key=>p.evaluate(k=>localStorage.getItem(k),key);
  const click=v=>el('#statsChoice [data-choice="'+v+'"]').click();
  async function expect(n) {
    for(let i=0;i<45 && calls.length<n;i++)await p.waitForTimeout(60);
    await p.waitForTimeout(120);
    assert.equal(calls.length,n,JSON.stringify(calls));
  }
  await go('index.html');
  await el('#statsChoice').waitFor();
  await fit();
  assert.equal(await stored(choice),null);
  if(process.env.STATS_SHOTS)await p.screenshot({path:'../stats-home-'+width+'.png'});
  await go(url('da-1-1')+'?path=analyst&private=hidden#brief');
  await fit();
  await el('.end-actions [data-done]').scrollIntoViewIfNeeded();
  await expect(0);
  await click('off');
  await go('course.html');
  assert.equal(await stored(choice),'off');
  assert.equal(await stored(month),null);
  assert.ok(!await el('#statsChoice').isVisible());
  await go('privacy.html#statistics');
  await fit();
  await expect(0);
  if(process.env.STATS_SHOTS)await p.screenshot({path:'../stats-choice-'+width+'.png'});
  await click('on');
  await expect(0);
  assert.equal(await stored(choice),'on');
  await go('personal.html');
  await go('survey.html');
  await expect(0);
  await p.evaluate(()=> {
    localStorage.setItem('a101-notes','[{"text":"private"}]');
    localStorage.setItem('a101-done','["da-1-3","da-1-4"]');
  });
  await p.addInitScript(()=>{
    if(location.search.includes('private=hidden'))
      Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  });
  await go(url('da-1-1')+'?path=analyst&private=hidden');
  await expect(0);
  assert.equal(await stored(month),null);
  await p.evaluate(()=>{
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(1);
  assert.deepEqual(calls[0],{metrics:['month','day','open','reach1','start'],lesson:'da-1-1'});
  assert.equal(JSON.parse(await stored(month)).started,true);
  await p.evaluate(()=>history.replaceState(null,'',location.pathname));
  await p.reload();
  await expect(1);
  await el('.end-actions [data-done]').scrollIntoViewIfNeeded();
  await expect(2);
  assert.deepEqual(calls[1],{metrics:['end'],lesson:'da-1-1'});
  for(let i=0;i<3;i++)await el('.end-actions [data-done]').click();
  await expect(3);
  assert.deepEqual(calls[2],{metrics:['done'],lesson:'da-1-1'});
  await go(url('team-1-1'));
  await expect(4);
  await go(url('team-6-3'));
  await expect(5);
  assert.deepEqual(calls[3],{metrics:['open'],lesson:'team-1-1'});
  assert.deepEqual(calls[4],{metrics:['open','reach3'],lesson:'team-6-3'});
  // Upgrade an existing browser. Prior openings prevent a false first start even at rollover.
  await p.evaluate(k=>localStorage.setItem(k,'{"date":"2001-01-01","lessons":{"team-6-3":7}}'),month);
  await p.reload();
  await expect(6);
  assert.deepEqual(calls[5],{metrics:['month','day','open','reach1'],lesson:'team-6-3'});
  assert.equal(JSON.parse(await stored(month)).started,true);
  // A month of browsing without lessons must not reset the first opening either.
  await p.evaluate(k=>localStorage.setItem(k,'{"date":"2001-02-01","lessons":{},"started":true}'),month);
  await p.reload();
  await expect(7);
  assert.deepEqual(calls[6],{metrics:['month','day','open','reach1'],lesson:'team-6-3'});
  const settings=await ctx.newPage();
  await settings.goto(base+'privacy.html#statistics');
  await settings.locator('#statsChoice [data-choice=off]').click();
  assert.equal(await stored(choice),'off');
  assert.equal(await stored(month),null);
  await settings.close();
  await p.bringToFront();
  await el('.end-actions [data-done]').scrollIntoViewIfNeeded();
  await go(url('da-1-4'));
  await expect(7);
  await p.evaluate(k=>localStorage.removeItem(k),choice);
  await go('index.html');
  await click('on');
  await expect(8);
  assert.deepEqual(calls[7],{metrics:['month','day']});
  assert.equal(JSON.parse(await stored(month)).started,false);
  offline=true;
  await go(url('da-1-2'));
  await expect(9);
  assert.deepEqual(calls[8],{metrics:['open','reach1','start'],lesson:'da-1-2'});
  await p.reload();
  await expect(9);
  await go('personal.html#local-data');
  await el('#clearLocal').click();
  await el('#clearCheck').check();
  await el('#clearConfirm').click();
  await el('#clearStatus').waitFor();
  assert.equal(await stored(choice),null);
  assert.equal(await stored(month),null);
  await go('index.html');
  await expect(9);
  // Never submit forms in live mode. Local account requests only reach this stub.
  if (!live) {
    offline=false;
    await p.route('**/course-sync', r=>{
      const req=r.request(), headers={'access-control-allow-origin':'*',
        'access-control-allow-methods':'POST','access-control-allow-headers':'content-type, x-course-session'};
      if(req.method()==='OPTIONS')return r.fulfill({headers,status:204});
      const {op,login}=req.postDataJSON();
      if(op==='logout')return r.fulfill({headers,json:{ok:true}});
      if(op!=='signup' && op!=='signin')return r.abort();
      if(login==='taken')return r.fulfill({headers,status:409,json:{error:'signup'}});
      return r.fulfill({headers,json:{id:'sample-account',login,token:'test-session',version:0,data:{}}});
    });
    async function authenticate(op, login) {
      await go('personal.html?auth='+op);
      await el('#syncForm [name=login]').fill(login);
      await el('#syncForm [name=password]').fill('local-test-only');
      if(op==='signup')await el('#syncForm [name=repeat]').fill('local-test-only');
      await el('#syncForm [type=submit]').click();
      if(login==='taken')await el('#syncError').filter({hasText:'логин недоступен'}).waitFor();
      else await el('.sync-count').first().waitFor();
      assert.equal(await stored('a101-cloud-v1'),null);
    }
    await authenticate('signup','no_choice');
    await expect(9);
    await go('privacy.html#statistics');
    await click('off');
    await authenticate('signup','declined');
    await expect(9);
    await go('privacy.html#statistics');
    await click('on');
    await authenticate('signin','returning');
    await authenticate('signup','taken');
    await expect(9);
    // Creation counts at the preview, even if the reader declines to merge progress.
    await authenticate('signup','new_reader');
    await expect(10);
    assert.deepEqual(calls[9],{metrics:['signup']});
    assert.equal(await stored(month),null);
    await el('#syncClose').click();
  }
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw Error('disabled')}}));
  await go('privacy.html#statistics');
  assert.match(await el('#statsChoice [role=status]').innerText(),/выключена/);
  await expect(live?9:10);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(width,'px · до согласия 0, дедупликация, отметка, смена месяца, отказ в другой вкладке, сбой сети и сброс OK');
}
async function stats(browser) {
  for(const p of lessons) {
    const file = p.file+'.html';
    assert.ok(fs.readFileSync(path.join(site,file),'utf8').includes('data-stats="ask" data-stats-lesson="'+p.id+'"'),file);
    assert.ok(!fs.readFileSync(path.join(site,'../dist/standalone',file),'utf8').includes('src="stats.js"'));
  }
  for(const w of [320,1366]) await test(browser,w);
}
module.exports = stats;
if (require.main === module) (async()=>{
  const b=await chromium.launch();
  try { await stats(b); } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
