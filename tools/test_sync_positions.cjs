// После сборки с синхронизацией: node tools/test_sync_positions.cjs. HTTP-сервер не нужен.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const site = path.resolve(__dirname, '../site');
const base = 'http://127.0.0.1:8517/';
const lessons = require('../engine/course.json').blocks.flatMap(b => b.topics.flatMap(t => t.pages));
const file = id => lessons.find(p => p.id === id).file + '.html';
const product = file('da-11-5') + '?path=product#code', outside = file('ml-2-2') + '#code';
const cloud = {id:'test', login:'reader', positions:1, version:0, data:{}};
const errors = [], requests = [];

async function device(browser,width=1366) {
  const page = await browser.newPage({serviceWorkers:'block', reducedMotion:'reduce',viewport:{width,height:820}});
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  await page.context().route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method() === 'GET' && url.origin === new URL(base).origin) {
      const asset = path.resolve(site, '.' + decodeURIComponent(url.pathname));
      if (asset.startsWith(site + path.sep) && fs.statSync(asset, {throwIfNoEntry:false})?.isFile())
        return route.fulfill({path:asset});
    }
    if (!url.pathname.endsWith('/course-sync') && url.hostname !== '127.0.0.1') return route.abort();
    const headers = {'access-control-allow-origin':'*', 'access-control-allow-methods':'POST',
      'access-control-allow-headers':'content-type, x-course-session'};
    if (req.method() === 'OPTIONS') return route.fulfill({status:204, headers});
    if (req.method() !== 'POST') return route.abort();
    const body = req.postDataJSON();
    requests.push(body);
    if (body.op === 'write') {
      cloud.data = body.data;
      cloud.version++;
    }
    const json = body.op === 'signin' ? {...cloud, token:'offline-session'} : cloud;
    return route.fulfill({headers, json});
  });
  return page;
}

async function signIn(page) {
  await page.goto(base + 'personal.html?auth=signin');
  await page.locator('#syncForm [name=login]').fill(cloud.login);
  await page.locator('#syncForm [name=password]').fill('offline-test-only');
  const submit = page.locator('#syncForm [type=submit]');
  await submit.click();
  await page.locator('.sync-count').first().waitFor();
  await submit.click();
  await page.locator('#syncStatus').filter({hasText:'Синхронизировано'}).waitFor();
}

async function test(browser) {
  const a = await device(browser);
  for (const [url, id] of [[product,'da-11-5'], [outside,'ml-2-2']]) {
    await a.goto(base + url);
    await a.waitForFunction(id => {
      const last = JSON.parse(localStorage['a101-last'] || '{}');
      return last.id === id && last.section === 'code';
    }, id);
  }
  await a.evaluate(() => {
    const set = (k,v) => localStorage.setItem(k, JSON.stringify(v));
    set('a101-notes', [{id:'da-11-5', section:'code', at:Date.now(), key:'test-note-111',
      quote:'private quote', text:'private text'}]);
    set('da-11-5-answers', {q0:1});
    set('a101-repeats', {'da-11-5:q0':{step:1, due:Math.floor(Date.now()/86400000)+2}});
  });
  await signIn(a);
  // An existing account gets the medal locally even before the server update.
  assert.ok(await a.evaluate(()=>JSON.parse(localStorage['a101-badges-v1']).won.includes('signup')));
  assert.equal(cloud.data['badge/signup'], undefined);
  assert.equal(cloud.data['position/product'], 'da-11-5#code');
  assert.equal(cloud.data.last, 'ml-2-2#code#');
  assert.equal(cloud.data.path, 'product');
  await a.close();

  const b = await device(browser,390);
  await signIn(b);
  for (const [url, button] of [['personal.html','#meResume'], ['index.html','#resume'], ['paths.html#product','#followPath']]) {
    if (url !== 'personal.html') await b.goto(base + url);
    assert.equal(await b.locator(button).getAttribute('href'), product, button);
    assert.ok(await b.locator('#previousLesson').isVisible(), url);
    assert.equal(await b.locator('#previousLesson').getAttribute('href'), outside, url);
  }
  // Upgrade a signed-in tab before the function rolls out, with a pending offline mark.
  await b.goto(base+'start.html');
  delete cloud.positions;
  delete cloud.data['position/product'];
  const start = requests.length;
  await b.evaluate(() => {
    const s=JSON.parse(localStorage['a101-cloud-v1']);
    delete s.point;
    delete s.positions;
    localStorage.setItem('a101-cloud-v1',JSON.stringify(s));
    localStorage.setItem('a101-done','["da-1-1"]');
  });
  await b.goto(base+'personal.html');
  await b.waitForFunction(()=>JSON.parse(localStorage['a101-cloud-v1']).base['done/da-1-1']===1);
  assert.equal(requests.slice(start).find(q=>['read','write'].includes(q.op)).op,'read');
  assert.equal(cloud.data['position/product'],undefined);
  assert.equal(await b.locator('#meResume').getAttribute('href'),product);
  // A read against the updated server should backfill the point, without another login.
  cloud.positions=1;
  cloud.signupBadge=1;
  await b.locator('#syncNow').click();
  await b.waitForFunction(()=>JSON.parse(localStorage['a101-cloud-v1']).point?.['position/product']==='da-11-5#code');
  assert.equal(cloud.data['position/product'],'da-11-5#code');
  assert.equal(cloud.data['done/da-1-1'],1);
  assert.equal(cloud.data['badge/signup'],1);
  assert.equal(cloud.data.last,'ml-2-2#code#');
  const writes=requests.filter(r=>r.op==='write').length;
  await b.locator('#syncNow').click();
  await b.waitForFunction(()=>!document.querySelector('#syncNow').disabled);
  assert.equal(requests.filter(r=>r.op==='write').length,writes);
  // A stale device that only opens the cabinet must not overwrite a newer point.
  await b.goto(base+'start.html');
  await b.evaluate(() => {
    const s=JSON.parse(localStorage['a101-cloud-v1']);
    delete s.point;
    delete s.positions;
    s.base.last='da-3-1#idea#product';
    s.version--;
    localStorage.setItem('a101-cloud-v1',JSON.stringify(s));
    localStorage.setItem('a101-last',JSON.stringify({id:'da-3-1',section:'idea',path:'product'}));
    localStorage.setItem('a101-path-positions',JSON.stringify({product:{id:'da-3-1',section:'idea'}}));
  });
  await b.goto(base+'personal.html');
  await b.waitForFunction(()=>JSON.parse(localStorage['a101-cloud-v1']).positions===1);
  await b.waitForFunction(url=>document.querySelector('#meResume').getAttribute('href')===url,product);
  assert.equal(cloud.data['position/product'],'da-11-5#code');
  assert.equal(requests.filter(r=>r.op==='write').length,writes);
  for (const body of requests) {
    assert.equal(body.positions, 1);
    assert.equal(body.awards, 1);
    assert.equal(body.signupBadge, 1);
    assert.doesNotMatch(JSON.stringify(body), /private|answers|recent|repeats|notes|quote/i);
    for (const key of Object.keys(body.data || {}))
      assert.match(key, /^(last|path|position\/product|done\/da-1-1|streak-best|streak\/\d+|badge\/[a-z0-9-]+)$/);
  }
  assert.deepEqual(errors, []);
  console.log('Два профиля · DA 11.5 в маршруте, ML 2.2 вне маршрута, приватность и обновление старого клиента OK');
}

module.exports = test;
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  try { await test(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
