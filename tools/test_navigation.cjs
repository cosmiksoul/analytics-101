// После полной сборки: node tools/test_navigation.cjs
// Тесты работают на файлах из site/ в новом профиле Chromium.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const course = require('../engine/course.json');
const root = path.join(__dirname, '..', 'site');
const url = file => pathToFileURL(path.join(root, file)).href;
const lessons = course.blocks.flatMap(b => b.topics.flatMap(t => t.pages)).filter(p => p.file);
const longest = lessons.reduce((a, b) => a.title.length > b.title.length ? a : b);
const home = url('index.html');
const toc = url('course.html');
const errors = [];

async function layout(page, name) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(size[0] <= size[1] + 1, name + ' overflow ' + size);
}

async function test(page, width) {
  page.on('pageerror', e => { console.error(e); errors.push(e.message); });
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(20000);
  const el = selector => page.locator(selector);
  await page.route('https://**', route => route.abort());
  await page.goto(home);
  await layout(page, 'index');
  const footer = await el('.home > .foot').evaluate(f => {
    const centers = [...f.children].map(item => {
      const range = document.createRange();
      range.selectNodeContents(item);
      const rect = range.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    return {space: f.parentElement.getBoundingClientRect().bottom - f.previousElementSibling.getBoundingClientRect().bottom,
            spread: Math.max(...centers) - Math.min(...centers)};
  });
  assert.ok(footer.space <= (width >= 768 ? 110 : 135), 'лишняя высота футера ' + footer.space);
  if (width >= 768) assert.ok(footer.spread <= 1, 'строка футера не выровнена ' + footer.spread);
  const start = await el('.subject').first().evaluate(s => s.offsetTop);
  assert.ok(start < 820);
  assert.equal(await el('[data-lesson]').count(), lessons.length);
  assert.equal(await el('.subject[open]').count(), 0);
  await el('#module-bi > summary').press('Enter');
  await el('#unit-bi-01 > summary').press('Space');
  assert.equal(await el('[data-lesson]:visible').count(), 3);
  assert.equal(await el('#module-bi .module-links a').count(), 2);
  await el('#module-bi .open-units').click();
  assert.equal(await el('[data-lesson]:visible').count(), 47);
  await layout(page, 'all lessons');
  await el('#programQuery').fill('BI 1.1 почему');
  assert.deepEqual(await el('[data-lesson]:visible').evaluateAll(as => as.map(a => a.dataset.lesson)), ['bi-1-1']);
  await el('#programQuery').fill('срез');
  assert.ok(await el('.term-hit:visible').count() > 0);
  assert.equal(await el('[data-lesson="bi-1-1"]').getAttribute('href'), 'bi-1-1-sales-snapshot.html#term-t1');
  await el('#programQuery').fill('неттакогоурока');
  assert.equal(await el('.subject:visible').count(), 0);
  await el('#clearProgram').click();
  assert.equal(await el('#module-bi .unit[open]').count(), 12);
  await el('#programQuery').fill('A/B');
  assert.ok(await el('[data-lesson]:visible').count() > 0);
  await el('#clearProgram').click();
  await el('#module-bi .open-units').click();
  await page.evaluate(p => localStorage.setItem('a101-last', JSON.stringify(p)), longest);
  await el('#module-bi .module-links a').first().click();
  await page.waitForURL(url('bi-glossary.html'));
  await el('#guideQuery').fill('snapshot');
  assert.ok(await el('.entry:visible').count() > 0);
  await el('#chapter').selectOption('01');
  await el('#guideQuery').fill('срез');
  assert.ok(await el('.origin:visible').count() > 0);
  assert.equal(await el('.origin:not([data-chapter="01"]):visible').count(), 0);
  await layout(page, 'filtered');
  const ref = await el('.origin:visible').first().getAttribute('href');
  await el('.origin:visible').first().click();
  await page.waitForURL('**/*#term-*');
  assert.ok(ref.includes('#term-'));
  assert.equal(await el('.term:target').count(), 1);
  assert.equal(await el('.side .module-links a').count(), 2);
  if (width <= 980) await el('#menuBtn').click();
  await el('.side .module-links a').last().click();
  await page.waitForURL(url('bi-links.html'));
  await el('#chapter').selectOption('01');
  assert.ok(await el('.origin:visible').count() > 0);
  await el('.origin:visible').first().click();
  await page.waitForURL('**/*#src-*');
  assert.equal(await el('.sources li:target').count(), 1);
  assert.equal(await el('.more-guide a').count(), 2);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('a101-last')).file), longest.file);
  await page.goto(toc + '#bi');
  const height = await page.evaluate(() => document.body.scrollHeight);
  await el('#m-bi .compact-toggle').check();
  const compact = await page.evaluate(() => document.body.scrollHeight);
  assert.ok(compact < height * .7);
  await el('#m-bi .mk').first().click();
  await el('#m-bi input[data-page]').first().check();
  await page.reload();
  assert.ok(await el('#m-bi .compact-toggle').isChecked());
  assert.ok(await el('#m-bi input[data-page]').first().isChecked());
  await layout(page, 'compact');
  await page.goto(home);
  assert.equal(await el('#resume').getAttribute('href'), longest.file + '.html');
  assert.ok(await el('#start').isHidden());
  await layout(page, 'resume');
  assert.equal(await el('.unit a.finished').count(), 1);
  await el('#favorites').click();
  assert.equal(await el('.unit a:visible').count(), 1);
  await el('#clearProgram').click();
  assert.ok(await el('#module-bi').evaluate(m => m.open));
  console.log(width, {firstModule: start, height, compact});
  for (const b of course.blocks.filter(x => x.ready)) {
    await page.goto(toc + '#' + b.key + '-01');
    assert.equal(await el('.mod:visible').getAttribute('data-mod'), b.key);
    await layout(page, b.key);
    for (const kind of ['glossary','links']) {
      await page.goto(url(b.key + '-' + kind + '.html'));
      assert.ok(await el('.entry').count() > 0);
      assert.equal(await el('.entry').count(), Number(await el('#found').textContent()));
      await layout(page, b.key + '-' + kind);
      await el('#guideQuery').fill('xxxyyynotfound');
      assert.ok(await el('#noEntries').isVisible());
      await el('#clearGuide').click();
      assert.equal(await el('.group[hidden]').count(), 0);
    }
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 390, 768, 1366]) {
      const page = await browser.newPage({viewport: {width, height: 820}, reducedMotion:'reduce'});
      await test(page, width);
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log('Navigation OK');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
