// После сборки site/ — node tools/test_outcomes.cjs. Тесты не обращаются к внешним сайтам.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const url = name => pathToFileURL(path.resolve(__dirname, '../site', name)).href;
const modules = { da: 9, bi: 9, de: 10, ml: 8, ai: 9, team: 9 };
const errors = [];

async function layout(page, label) {
  const overflow = await page.evaluate(() => {
    const wide = [...document.querySelectorAll('.outcomes summary, .outcomes p, .volumes a, .rights, .program-tail')]
      .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2);
    return [document.documentElement.scrollWidth - innerWidth, ...wide.map(el => el.innerText.slice(0, 40))];
  });
  assert.deepEqual(overflow, [0], label);
}

async function check(browser, width, script = true) {
  const page = await browser.newPage({ viewport: { width, height: 840 }, javaScriptEnabled: script });
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(7500);
  if (width === 375) await page.addInitScript(() => localStorage.setItem('a101-theme', 'dark'));
  const find = sel => page.locator(sel);
  await page.goto(url('index.html'));
  await page.evaluate(() => document.fonts.ready);
  await layout(page, 'главная ' + width);
  await find('#faq a[href="outcomes.html"]').click();
  assert.equal(await find('h1').innerText(), 'Чему учит этот учебник');
  assert.equal(await find('.decision').count(), 6);
  assert.equal(await find('.skill').count(), 54);
  if (!script) {
    assert.equal(await find('.profiles .profile:visible').count(), 6);
    assert.equal(await find('.mix:visible').count(), 2);
    await find('#ai summary').last().click();
    assert.ok(await find('#ai .skill[open] .refs a').first().isVisible());
    await layout(page, 'без JS');
    return page.close();
  }
  assert.equal(await find('.profiles .profile:visible').getAttribute('id'), 'da');
  if (width === 375) assert.equal(await find('html').getAttribute('data-theme'), 'dark');
  await find('[aria-controls="orders"]').click();
  assert.equal(await find('#orders text:not([class])').allTextContents().then(x => x.join('/')), '160/170');
  assert.equal(await find('.mix:visible').count(), 1);
  await find('[aria-controls="revenue"]').click();
  assert.deepEqual(await find('#revenue text:not([class])').allTextContents(), ['280 тыс. ₽', '220 тыс. ₽']);
  for (const [key, count] of Object.entries(modules)) {
    await find('.volumes a[href="#' + key + '"]').click();
    assert.equal(await find('.profiles .profile:visible').getAttribute('id'), key);
    assert.equal(await find('.skill:visible').count(), count);
    assert.equal(await find('.volumes a[aria-current]').getAttribute('href'), '#' + key);
    await find('#' + key + ' summary').first().press('Enter');
    assert.ok(await find('#' + key + ' .skill[open] .refs a').first().isVisible());
    await page.evaluate(() => document.querySelectorAll('details').forEach(el => el.open = true));
    await layout(page, key + ' ' + width);
    await page.evaluate(() => document.querySelectorAll('details').forEach(el => el.open = false));
  }
  await page.goBack();
  await find('#ai').waitFor();
  await page.goForward();
  await find('#team').waitFor();
  await page.reload();
  await find('#team').waitFor();
  await page.emulateMedia({media:'print'});
  assert.equal(await find('.profiles .profile:visible').count(), 6);
  assert.equal(await find('.mix:visible').count(), 2);
  await page.emulateMedia({media:'screen'});
  if (width === 1280) {
    const [download] = await Promise.all([page.waitForEvent('download'), find('a[download]').click()]);
    assert.equal(download.suggestedFilename(), 'outcomes.csv');
    const csv = require('node:fs').readFileSync(await download.path(), 'utf8').trim();
    assert.equal(csv.split(/\r?\n/).length, 55);
    assert.match(csv,/TEAM 6\.2/);
    await find('.volumes a[href="#ai"]').click();
    await find('#ai summary').first().click();
    await find('#ai .skill[open] .refs a').last().click();
    await find('.task[data-task="ai-15-2"][open]').waitFor();
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 375, 768, 840, 1280]) await check(browser, width);
    await check(browser, 360, false);
    assert.deepEqual(errors, []);
    console.log('Сверка · 6 модулей, 54 примера, диаграммы, история, CSV, практика, печать, без JS — OK');
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
