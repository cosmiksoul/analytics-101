// Run against the two local builds, see LABS.md. All requests stay on this origin.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const site = process.env.LABS_ORIGIN || 'http://127.0.0.1:8469';
const course = site + '/analytics-101/';
const calc = site + '/retention-calculator/';
const {tasks, lessons} = require('../site/ltv.json');
const answers = {returns:50, cohort:'entrant', forecast:'down', refunds:16, payback:13, channel:1};
const errors = [];
const key = id => 'a101-ltv-ok-' + id;
async function fit(p) {
  await p.evaluate(() => document.fonts.ready);
  const size = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(size[0] <= size[1] + 1, p.url() + ' overflow ' + size);
}
async function setValue(p, n) {
  const range = p.locator('#value');
  await range.press('Home');
  for (let i = Number(await range.getAttribute('min')); i < n; i++) await range.press('ArrowRight');
  assert.equal(await range.inputValue(), String(n));
}
async function walk(browser, width) {
  const ctx = await browser.newContext({viewport:{width,height:815}, reducedMotion:'reduce'});
  ctx.setDefaultTimeout(11000);
  await ctx.route('**/*', r => r.request().url().startsWith(site + '/') ? r.continue() : r.abort());
  ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  const home = await ctx.newPage();
  await home.goto(course + 'index.html');
  await home.locator('.lab-nav a[href="ltv.html"]').click();
  await home.waitForURL(course + 'ltv.html');
  await home.locator('#launch').waitFor();
  assert.equal(await home.locator('#task-list a').count(), tasks.length);
  await fit(home);
  for (const [lesson, row] of Object.entries(lessons)) {
    await home.goto(course + row.url + '?path=analyst');
    const t = tasks.find(t => t.lesson === lesson);
    const button = home.locator('.lesson-task [data-ltv-task]');
    await button.waitFor({state:'attached'});
    assert.ok((await button.getAttribute('href')).includes('task=' + t.id));
    if (lesson === 'da-10-2') {
      await button.click();
      await home.waitForURL(course + 'ltv.html?task=forecast&path=analyst');
      assert.ok((await home.locator('#launch').getAttribute('href')).endsWith('&path=analyst'));
    }
  }
  await home.goto(course + 'ltv.html?task=returns&path=analyst');
  await home.evaluate(() => {
    localStorage.setItem('a101-theme','dark');
    localStorage.setItem('rcl_theme','light');
    localStorage.setItem('a101-sql-ok-march','1');
    localStorage.setItem('a101-case-payments','2');
  });
  const [p] = await Promise.all([ctx.waitForEvent('page'), home.locator('#launch').click()]);
  const el = selector => p.locator(selector);
  for (const [i, t] of tasks.entries()) {
    if (i) await el('.lab-check a.lab-primary').click();
    await p.waitForURL(calc + '?course=analytics-101&task=' + t.id + '&path=analyst');
    await el('.lab-check').waitFor();
    assert.equal(await el('h1').innerText(), t.title);
    assert.equal(await el('.back-lesson').getAttribute('href'), '/analytics-101/' + lessons[t.lesson].url + '?path=analyst');
    assert.equal(await el('html').getAttribute('data-theme'), 'dark');
    await fit(p);
    await el('.lab-check summary').click();
    assert.equal(await el('.lab-check details p').innerText(), t.hint);
    await el('.lab-check button.lab-primary').click();
    await el('.lab-response.retry').waitFor();
    assert.equal(await p.evaluate(k => localStorage.getItem(k), key(t.id)), null);
    if (t.id === 'forecast') await el('.lab-observation input').check();
    if (['returns','refunds','payback'].includes(t.id)) {
      if (t.id === 'refunds') {
        await el('#value').press('End');
        await p.waitForFunction(() => Number(document.querySelector('line.cac').getAttribute('y1')) > 0);
        await el('.lab-reset').click();
        assert.equal(await el('#value').inputValue(), '0');
      }
      await setValue(p, answers[t.id]);
    } else await el('input[name=choice][value="' + answers[t.id] + '"]').check();
    assert.equal(await p.evaluate(k => localStorage.getItem(k), key(t.id)), null);
    await el('.lab-check button.lab-primary').click();
    await el('.lab-response.success').waitFor();
    assert.ok((await el('.lab-response').innerText()).includes(t.success));
    await home.waitForFunction(n => document.querySelectorAll('#task-list [data-done]').length === n, i + 1);
    assert.equal(await p.evaluate(k => localStorage.getItem(k), key(t.id)), '1');
    await fit(p);
    if (t.id === 'payback') {
      assert.match(await el('.lab-metrics').innerText(), /7,57[\s\S]*6,06/);
      // Свободный режим показывает LTV по выручке до вычета переменных расходов.
      const [free] = await Promise.all([ctx.waitForEvent('page'), el('.free-link').click()]);
      await free.locator('.kpi-tile').first().waitFor();
      assert.equal(new URL(free.url()).search, '');
      assert.equal(await free.locator('html').getAttribute('data-theme'), 'light');
      assert.equal(await free.locator('[role=radio][aria-checked=true]').innerText(), 'Month');
      assert.equal(await free.getByLabel('Conversion percent').inputValue(), '15');
      assert.match(await free.locator('.kpi-tile').filter({hasText:/^LTV per acquired/}).innerText(), /\$7\.57[\s\S]*M13/);
      await fit(free);
      await free.close();
    }
    console.log(width, t.id, 'OK');
  }
  await el('.lab-check a.lab-primary').click();
  await p.waitForURL(course + 'ltv.html');
  await p.locator('#task-status').waitFor();
  assert.equal(await el('#task-count').innerText(), 'Решено 6 из 6');
  await home.goto(course + 'index.html#progress');
  const download = home.waitForEvent('download');
  await home.locator('#downloadProgress').click();
  const data = JSON.parse(await fs.readFile(await (await download).path(), 'utf8'));
  assert.deepEqual(data.labs, {sql:['march'],cases:{payments:2},ltv:tasks.map(t=>t.id)});
  assert.equal(data.completed.length, 0);
  await ctx.close();
}
async function fallback(browser) {
  const p = await browser.newPage({viewport:{width:360,height:800}});
  p.setDefaultTimeout(9000);
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/*', r => r.request().url().startsWith(site + '/') ? r.continue() : r.abort());
  await p.goto(calc + '?course=analytics-101&task=unknown');
  await p.getByText('Задание не найдено').waitFor();
  await p.addInitScript(() => { Storage.prototype.setItem = () => { throw Error('unavailable'); }; });
  await p.goto(calc + '?course=analytics-101&task=cohort');
  await p.locator('input[value=entrant]').check();
  await p.locator('.lab-check button.lab-primary').click();
  await p.getByText(/Браузер запретил сохранение/).waitFor();
  await p.route('**/ltv.json', r => r.fulfill({json:{version:0,tasks:[]}}));
  await p.reload();
  await p.getByText('Не удалось загрузить задания').waitFor();
  await fit(p);
  assert.equal(await p.locator('.lab-check').count(), 0);
  await p.close();
}
(async () => {
  const browser = await chromium.launch();
  try {
    assert.deepEqual(tasks.map(t => t.id), Object.keys(answers));
    for (const width of [1366,320]) await walk(browser,width);
    await fallback(browser);
    assert.deepEqual(errors,[]);
    console.log('LTV course round trip, transfer, fallback and blocked storage OK');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
