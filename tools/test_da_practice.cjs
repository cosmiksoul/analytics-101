// После python build.py --all и python tools/build_site.py
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.join(__dirname, '../site');
const lessons = require('../engine/course.json').blocks.find(b => b.key === 'da').topics.flatMap(t => t.pages);
const file = id => lessons.find(lesson => lesson.id === id).file;
const url = id => pathToFileURL(path.join(root, file(id) + '.html')).href;
const jobs = { 'da-2-4': 'managers_march.csv', 'da-8-4': 'receipts.csv', 'da-9-4': 'weekly_sales.csv' };
const guided = '1-1 1-2 1-3 1-4 2-1 2-2 3-5 6-4 8-3 11-5'.split(' ').map(k => 'da-' + k);

async function test(browser, width) {
  const page = await browser.newPage({ viewport: {width, height: 900}, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.route('https://**', route => route.abort());
  const el = selector => page.locator(selector);
  const fit = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth + 1), page.url());

  await page.goto(url('da-1-1') + '?path=analyst');
  assert.equal(await el('section[data-sec]').first().getAttribute('data-sec'), 'brief');
  const box = el('.brief-reply');
  assert.equal(await el('.brief-reply[open]').count(), 0);
  await box.first().locator('summary').press('Enter');
  const fields = el('.brief-calc input');
  for (const [a,b,message] of [
    ['', '', /Введите обе/], ['6740','6066',/порядок/], ['674','6740',/размер скидки/],
    ['6066','6066',/второго поля/], ['6065','6740',/90%/],
    ['6 066,00 ₽','6 740',/Обе суммы верны/]
  ]) {
    await fields.first().fill(a);
    await fields.last().fill(b);
    await fields.last().press('Enter');
    assert.match(await el('.brief-calc output').innerText(),message);
  }
  assert.equal(await el('.brief-reply[open]').count(),1);
  assert.equal(await el('.check .choice:disabled').count(),0);
  await box.last().locator('summary').click();
  assert.match(await box.last().innerText(), /6\s066/);
  await fit();

  for (const id of guided) {
    await page.goto(url(id));
    const extra = el('details.deeper');
    assert.ok(await extra.count(),id);
    assert.equal(await el('details.deeper[open], details.deeper .check, details.deeper [data-w]').count(), 0,id);
    await extra.first().locator('summary').press('Space');
    assert.ok(await extra.first().evaluate(d => d.open),id);
    await extra.evaluateAll(list => list.forEach(d => d.open = true));
    await fit();
  }

  const search = pathToFileURL(path.join(root,'practice.html'));
  search.searchParams.set('module','da');
  search.searchParams.set('q','самостоятельная работа');
  await page.goto(search.href);
  const hits = await el('.task').evaluateAll(tasks => tasks.map(t => t.dataset.task));
  for (const id of Object.keys(jobs)) assert.ok(hits.includes(id),id);

  for (const [id,csv] of Object.entries(jobs)) {
    const lesson = url(id) + '?path=analyst#work';
    await page.goto(lesson);
    await el('a[data-assignment]').click();
    const card = el('[data-task="' + id + '"][open]');
    await card.waitFor();
    assert.ok((await card.innerText()).includes(csv),id);
    assert.equal(await card.locator('.solution[open]').count(),0);
    await card.locator('.clarification summary').click();
    assert.ok(await card.locator('.clarification p').isVisible());
    const solution = card.locator('.solution:not(.clarification)');
    assert.ok(!await solution.evaluate(d => d.open));
    await solution.locator('summary').click();
    assert.match(await solution.innerText(),/Проверьте свою работу/);
    await fit();
    const href = await card.locator('.task-bottom a').getAttribute('href');
    assert.equal(new URL(href,page.url()).href,lesson);
    await card.locator('.task-bottom a').click();
    await page.waitForURL(lesson);
    for (const f of [csv,'practice.md']) {
      const link = await el('#mat a[download][href$="/' + f + '"]').getAttribute('href');
      assert.ok(fs.statSync(path.join(root, link)).size>0,f);
    }
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width, 'px — вводное занятие, углублённые разделы, три задания и возврат к урокам');
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [360,1280]) await test(browser,width);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode = 1;});
