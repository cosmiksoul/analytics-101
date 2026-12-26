// Изолированные профили Chromium. Облачные вызовы всегда перехватываются, в том числе при проверке Pages.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const local = path.join(__dirname, '../site');
const origin = process.env.A101_TEST_URL || 'https://course.test/';
const KEY = 'a101-cloud-v1';
const unchanged = {'another-app':'keep', 'a101-unrelated':'keep', 'warpbook-sql':'keep', 'misc-answers':'keep'};
const errors = [];

async function profile(browser, width) {
  const ctx = await browser.newContext({viewport:{width,height:820}, reducedMotion:'reduce'});
  const calls = [];
  ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  await ctx.route('**/*', async route => {
    const req = route.request(), url = req.url();
    if (url.startsWith(origin)) {
      if (process.env.A101_TEST_URL) return route.continue();
      const name = new URL(url).pathname.slice(1);
      if (!/^(?:[\w.-]+\.(?:html|js|ico|png|css)|design\/[\w.-]+\.(?:js|css|svg|woff2))$/.test(name)) return route.abort();
      return route.fulfill({ path:path.join(local,name) });
    }
    if (url.endsWith('/functions/v1/course-sync')) {
      const op = req.postDataJSON().op;
      calls.push(op);
      return route.fulfill({json:op==='read'?{version:1,data:{'done/da-1-1':1,'badge/first':1}}:{ok:true}});
    }
    return route.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(7500);
  return {ctx,page,calls};
}

async function seed(page, signedIn) {
  await page.evaluate(({signedIn, KEY, unchanged}) => {
    const {lessons, labs} = window.A101;
    const raw = {
      'a101-done':['da-1-1'],'a101-compact':1,'a101-guest-v1':{},'a101-marks':['da-1-1'],
      'a101-notes':[{key:'sample',id:'da-1-1',quote:'sample',text:'private'}],
      'a101-last':{id:'da-1-1'},'a101-route':'core','a101-path':'analyst',
      'a101-repeats':{},'a101-practice':['da-1-1'],'a101-recent':[],'a101-path-starts':{},'a101-path-positions':{analyst:{id:'da-1-1'}},
      'a101-device-00000000-0000-4000-8000-000000000001':{raw:{},base:{}},
    };
    for(const id of Object.keys(lessons))raw[id+'-answers']={};
    for(const id of labs.ltv)raw['a101-ltv-ok-'+id]=1;
    for(const id of labs.sql)raw['a101-sql-ok-'+id]=1;
    for(const id of Object.keys(labs.cases))raw['a101-case-'+id]=1;
    if(signedIn)raw[KEY]={id:'test',login:'test',token:'fake',base:{},version:1,paused:true,at:Date.now()};
    for(const [k,v] of Object.entries(raw))localStorage.setItem(k,JSON.stringify(v));
    localStorage.setItem('a101-theme','dark');
    localStorage.setItem('a101-survey-hidden','1');
    localStorage.setItem('a101-stats-choice-v1','off');
    localStorage.setItem('a101-stats-month-v1','{}');
    for(const [k,v] of Object.entries(unchanged))localStorage.setItem(k,v);
    sessionStorage.setItem('a101-program','{}');
    sessionStorage.setItem('a101-practice-filters','module=bi');
    sessionStorage.setItem('a101-team-drafts','{}');
    sessionStorage.setItem('a101-context-link','{}');
    sessionStorage.setItem('other-tab','keep');
  },{signedIn, KEY, unchanged});
}

async function fit(p) {
  const dims=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
  assert(dims[0]>=dims[1]-1, p.url()+' '+dims);
}

async function confirmClear(page) {
  await page.locator('#clearLocal').click();
  assert(await page.locator('#clearConfirm').isDisabled());
  await page.locator('#clearCheck').check();
  await page.locator('#clearConfirm').click();
  await page.locator('#clearStatus').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
  await page.waitForFunction(()=>document.getElementById('mePercent').textContent==='0%');
}

async function test(browser, width, signedIn) {
  const {ctx,page:p,calls}=await profile(browser,width);
  await p.goto(origin+'privacy.html');
  await fit(p);
  assert.equal(await p.locator('script[src="course-sync.js"]').count(),0);
  await p.locator('a[href="personal.html#local-data"]').click();
  await p.waitForURL('**/personal.html#local-data');
  await p.locator('#clearLocal').waitFor();
  await fit(p);
  await seed(p,signedIn);
  await p.reload();
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  const entry=p.locator('#syncEntry');
  await entry.waitFor();
  assert.equal((await entry.textContent()).trim(),signedIn?'test':'Войти');
  const extra=await ctx.newPage();
  await extra.goto(origin+'da-1-1-jupyter-kernel.html');
  await extra.evaluate(()=>{
    sessionStorage.setItem('a101-program','{}');
    sessionStorage.setItem('a101-practice-filters','module=ml');
    sessionStorage.setItem('a101-team-drafts','{}');
  });
  await p.bringToFront();
  await p.locator('#clearLocal').click();
  assert(await p.locator('#clearConfirm').isDisabled());
  assert((await p.locator('#clearDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1)));
  await p.locator('#clearCheck').check();
  await p.keyboard.press('Escape');
  assert(await p.evaluate(()=>localStorage.getItem('a101-notes')!==null));
  assert.equal((await entry.textContent()).trim(),signedIn?'test':'Войти');
  await confirmClear(p);
  await extra.waitForURL('**/personal.html#local-data',{timeout:8000});
  assert.equal(await extra.evaluate(()=>sessionStorage.getItem('a101-program')),null);
  for (const tab of [p,extra]) assert.equal(await tab.evaluate(()=>sessionStorage.getItem('a101-practice-filters')),null);
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),unchanged);
  for (const tab of [p,extra]) assert.equal(await tab.evaluate(()=>sessionStorage.getItem('a101-team-drafts')),null);
  assert.deepEqual(await p.evaluate(()=>({...sessionStorage})),{'other-tab':'keep'});
  assert.equal((await entry.textContent()).trim(),'Войти');
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),unchanged);
  assert.deepEqual(calls,signedIn?['logout']:[]);
  await entry.click();
  await p.locator('[data-sync="signup"]').click();
  assert.equal(await p.locator('#syncDialog a[href="privacy.html#cloud"]').count(),1);
  await ctx.close();
  console.log(width, signedIn?'account':'guest', 'OK');
}

// Hold an in-flight read under the actual Web Lock until confirmation.
// The clear must wait, sign out, and never write empty progress back to the server.
async function duringSync(browser) {
  const {ctx,page:p,calls}=await profile(browser,390);
  await p.goto(origin+'personal.html');
  await p.evaluate(key=>{
    localStorage.setItem('a101-done','["da-1-1"]');
    localStorage.setItem(key,JSON.stringify({id:'student',login:'student',token:'fake',
      base:{'done/da-1-1':1},awards:{'badge/first':1},version:1,paused:false,at:1}));
  }, KEY);
  let release;
  const gate = new Promise(resolve=>{release=resolve;});
  await p.route('**/functions/v1/course-sync', async r=>{
    if(r.request().postDataJSON().op==='read')await gate;
    return r.fallback();
  });
  await p.reload();
  await p.waitForFunction(()=>document.querySelector('#syncNow')?.disabled);
  assert.ok(await p.locator('#clearLocal').isHidden());
  await p.locator('#meDataTitle').click();
  await p.locator('#clearLocal').click();
  await p.locator('#clearCheck').check();
  await p.locator('#clearConfirm').click();
  assert(await p.locator('#clearDialog').isVisible());
  release();
  await p.locator('#clearStatus').waitFor();
  await p.waitForFunction(()=>document.getElementById('mePercent').textContent==='0%');
  await p.waitForTimeout(1400);
  assert.deepEqual(calls,['read','logout']);
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),[]);
  await ctx.close();
  console.log('Concurrent sync OK');
}

async function keepSearch(browser) {
  const {ctx,page:p,calls}=await profile(browser,390);
  await p.goto(origin+'personal.html#notes');
  await p.evaluate(()=>{
    const notes=['da-3-2','bi-1-1'].map((id,i)=>({
      key:'my-note-000'+i,id,section:'code',quote:'',text:'Итоги '+i,at:Date.now()
    }));
    localStorage.setItem('a101-notes',JSON.stringify(notes));
  });
  await p.reload();
  await p.locator('#meModule').selectOption('bi');
  await p.locator('#meFind').fill('Итоги');
  await p.locator('#loginNote a[href="#local-data"]').press('Enter');
  await p.locator('#meDataBody').waitFor();
  assert.equal(new URL(p.url()).hash,'#notes');
  await p.locator('#meDataTitle').press('Enter');
  assert.ok(await p.locator('#clearLocal').isHidden());
  assert.equal(await p.locator('#meFind').inputValue(),'Итоги');
  assert.equal(await p.locator('#meModule').inputValue(),'bi');
  assert.equal(await p.locator('.me-row').count(),1);
  assert.deepEqual(calls,[]);
  await ctx.close();
  console.log('Guest search preserved OK');
}

async function refused(browser) {
  const {ctx,page:p,calls}=await profile(browser,390);
  await p.goto(origin+'personal.html');
  await p.evaluate(()=>{localStorage.setItem('a101-notes','[]');Storage.prototype.removeItem=()=>{throw new Error('denied')};});
  await p.locator('#meDataTitle').press('Enter');
  await p.locator('#clearLocal').click();
  await p.locator('#clearCheck').check();
  await p.locator('#clearConfirm').click();
  await p.locator('#clearError').waitFor();
  assert.equal(await p.locator('#clearStatus').textContent(),'');
  assert.equal(await p.evaluate(()=>localStorage.getItem('a101-notes')),'[]');
  assert.deepEqual(calls,[]);
  await ctx.close();
  console.log('Blocked storage OK');
}

(async()=>{
  for (const name of fs.readdirSync(local).filter(n=>n.endsWith('.html')&&!['privacy.html','404.html'].includes(n))) {
    assert(fs.readFileSync(path.join(local,name),'utf8').includes('rel="privacy-policy" href="privacy.html"'),name);
  }
  const browser=await chromium.launch();
  try {
    await test(browser,320,false);
    await test(browser,1280,true);
    await duringSync(browser);
    await keepSearch(browser);
    await refused(browser);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
