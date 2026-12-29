// После сборки site/ — node tools/test_design.cjs. Для проверки Pages задайте
// A101_TEST_URL с завершающим слешем. Разрешены только GET внутри каталога курса.
// Формы открываем в изолированных профилях, запросы к службе входа запрещены.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const site = path.resolve(__dirname, '../site');
const published = process.env.A101_TEST_URL;
const base = new URL(published || 'http://127.0.0.1:8080/analytics-101/');
assert(base.pathname.endsWith('/'), 'A101_TEST_URL должен заканчиваться на /');

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
  const errors = [];
  const find = sel => page.locator(sel);
  const show = sel => find(sel).waitFor({ state: 'visible' });
  const click = sel => find(sel).click();
  const open = file => page.goto(new URL(file, base).href);
  page.setDefaultTimeout(published ? 20000 : 5000);
  page.on('response', r => {
    if (r.status() >= 400) errors.push([r.status(), new URL(r.url()).pathname]);
  });
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const rel = url.pathname.slice(base.pathname.length) || 'index.html';
    const file = path.resolve(site, rel);
    if (route.request().method() !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname) ||
        !file.startsWith(site + path.sep) || !fs.existsSync(file)) {
      errors.push(url.origin + url.pathname);
      return route.abort();
    }
    return published ? route.continue() : route.fulfill({ path: file });
  });

  await open('');
  await require('./test_start.cjs')(page, width);
  await open('');
  await show('#book svg');
  const brand = find('course-nav').getByRole('link', {name:'Аналитика 101', exact:true});
  assert.equal(await brand.getAttribute('href'), 'index.html');
  assert.ok(await brand.locator('img[alt="101"]').evaluate(img => img.naturalWidth > 0));
  await show('course-nav .to-personal');
  assert.equal(await find('#about .directions a').count(), 3);
  const menu = width < 915 ? 'phone' : 'labs';
  const trigger = 'course-nav [aria-controls="' + menu + '"]';
  await click(trigger);
  await show('course-nav #' + menu + ' a[href="practice.html"]');
  if (menu === 'phone') {
    assert.equal(await find('#phone > a, #phone > .group, #phone .phone-help > a, #phone .phone-help > button').count(), 7);
    const labs = 'course-nav [aria-controls="phone-labs"]';
    const study = 'course-nav [aria-controls="phone-study"]';
    await click(labs);
    await show('#phone-labs a[href="practice.html#investigations"]');
    await click(study);
    assert.equal(await find(labs).getAttribute('aria-expanded'), 'false');
    assert.equal(await find(study).getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await find(study).getAttribute('aria-expanded'), 'false');
    assert.equal(await find(trigger).getAttribute('aria-expanded'), 'true');
    assert.ok(await find(study).evaluate(button => button.matches(':focus')));
  }
  await page.keyboard.press('Escape');
  assert.equal(await find(trigger).getAttribute('aria-expanded'), 'false');
  // Обзор возможностей остаётся на #about, а «О курсе» ведёт к вопросам.
  if (width < 915) {
    await click(trigger);
    await click('course-nav [aria-controls="phone-help"]');
  } else await click('course-nav [aria-controls="help"]');
  await click('course-nav a[href="#faq"]:visible');
  assert.equal(new URL(page.url()).hash, '#faq');
  assert.equal(await find('#faq h2').innerText(), 'О курсе');
  await click('course-nav #theme');
  assert.equal(await find('html').getAttribute('data-theme'), 'dark');
  const sample = '.cover a[href="#sample"]';
  assert.equal(await find(sample).innerText(), 'Пример из урока SQL');
  assert(await find(sample).evaluate(a => a.getBoundingClientRect().bottom + scrollY <= innerHeight));
  await click(sample);
  assert.equal(new URL(page.url()).hash, '#sample');
  // Соединение можно менять как по названию, так и с самой диаграммы.
  const checkJoin = async (mode, left, right) => {
    const n = 3 + Number(left) + Number(right);
    assert.equal(await find('#vennDemo').getAttribute('data-mode'), mode);
    assert.equal(await find('[data-join][aria-pressed=true]').getAttribute('data-join'), mode);
    assert.equal(await find('[data-side=left]').getAttribute('aria-pressed'), String(left));
    assert.equal(await find('[data-side=right]').getAttribute('aria-pressed'), String(right));
    assert.equal(await find('#nina').isVisible(), left);
    assert.equal(await find('#guestOrder').isVisible(), right);
    assert.equal(await find('#joinTable tbody tr:visible').count(), n);
    assert.equal(await find('#joinCount').textContent(), n === 5 ? '5 строк' : n + ' строки');
    assert.equal(await find('#joinPlay').getAttribute('data-auto'), 'false');
  };
  await checkJoin('inner', false, false);
  for (const [side, name] of [['left','Нина без заказа в отчёте'],['right','Заказ №704 без клиента в отчёте']]) {
    const button = page.getByRole('button',{name, exact:true});
    assert.equal(await button.getAttribute('data-side'),side);
    await button.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    await button.press('Space');
    await checkJoin('inner', false, false);
  }
  assert.deepEqual(await find('#joinTable tbody tr:visible td:first-child').allTextContents(), ['Аня', 'Аня', 'Илья']);
  await click('[data-join=left]');
  await checkJoin('left', true, false);
  assert.deepEqual(await find('#nina td').allTextContents(), ['Нина', 'NULL', 'NULL']);
  await click('[data-side=right]');
  await checkJoin('full', true, true);
  assert.deepEqual(await find('#guestOrder td').allTextContents(), ['NULL', '704', '900\u00a0₽']);
  await click('[data-side=left]');
  await checkJoin('right', false, true);
  await find('[data-side=right]').press('Space');
  await checkJoin('inner', false, false);
  await click('#joinPlay');
  assert.equal(await find('#joinPlay').getAttribute('data-auto'), 'true');
  await click('[data-join=right]');
  await checkJoin('right', false, true);
  await click('[data-join=full]');
  await checkJoin('full', true, true);
  await click('[data-join=inner]');
  await checkJoin('inner', false, false);

  await page.keyboard.press('/');
  assert(await find('#programQuery:focus').count());
  await find('#programQuery').fill('JOIN');
  await show('[data-lesson="da-3-2"]');
  await find('#programQuery').fill('TEAM 3.3');
  await show('[data-lesson="team-3-3"]');
  await find('#programQuery').fill('');
  await click('#module-da > summary');
  await click('#allChapters');
  assert.equal(await find('.subject[open]').count(), await find('.subject').count());
  await show('#module-team a[href="team.html#program"]');
  assert.equal(await find('#module-team .chapter').count(), 6);
  assert.equal(await find('#module-team .chapter a[data-lesson]').count(), 18);
  await click('.scope');
  await click('#showFull');
  assert(!await find('#program [data-route-toggle]').isChecked());

  await click('#sampleLink');
  await show('.quickMark');
  assert.equal(await find('html').getAttribute('data-theme'), 'dark');
  await click('.quickMark');
  assert.equal(await find('.quickMark').getAttribute('aria-pressed'), 'true');
  await show('.quickMark svg');
  await page.emulateMedia({ media: 'print' });
  assert(await find('course-nav').isHidden());
  assert(await find('.quickMark').isHidden());
  assert.equal(await find('html').evaluate(el => getComputedStyle(el).colorScheme), 'light');
  await page.emulateMedia({ media: 'screen' });
  await click('course-nav .brand');
  await show('#resume');
  assert(await find(sample).isHidden());
  assert.match(await find('#resume').getAttribute('href'), /da-3-2-join\.html/);
  await click('#favorites');
  await show('[data-lesson="da-3-2"]');
  assert.equal(await find('[data-lesson]:visible').count(), 1);
  await click('#favorites');

  if (published || fs.existsSync(path.join(site, 'course-sync.js'))) {
    await click('#about a[href*="auth=signup"]');
    await show('#syncDialog[open] input[name="password"]');
    await show('#syncDialog[open] input[name="repeat"]');
    assert.equal(await find('#syncDialog input[type="email"]').count(), 0);
    assert.equal(new URL(page.url()).search, '');
    await click('#syncClose');
    await show('#loginNote');
    await click('#syncEntry');
    await show('#syncDialog[open] input[name="password"]');
    await click('#syncClose');
  }

  for (const file of ['course.html#bi', 'da-glossary.html', 'da-links.html', 'paths.html',
                       'map.html', 'practice.html', 'cases.html?case=payments', 'sql.html', 'ltv.html',
                       'review.html', 'personal.html', 'license.html', 'privacy.html']) {
    await open(file);
    await show('h1:visible');
    assert.doesNotMatch(await page.title(), /[<>]/, file);
    await show('course-nav .to-personal');
    assert.equal(await find('html').getAttribute('data-theme'), 'dark', file);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), file);
    assert.equal(await find('course-nav a[href="index.html#faq"]').count(), 2, file);
    if (file === 'license.html') assert.equal(await find('.endNav a[href="index.html#faq"]').count(), 1);
    if (file.startsWith('cases.html?')) assert(await find('.introBand').isHidden());
    if (file === 'sql.html') await show('a[href^="/warpbook/"]:visible >> nth=0');
  }
  // Переключение темы в середине сцены должно сохранить шаг и поменять цвета схемы и плеера.
  if (width > 900) await page.setViewportSize({ width, height: 637 });
  await open('da-10-1-cac-arpu-margin.html');
  await show('#sc-stage');
  await find('.sc-sg[data-s="6"]').evaluate(el => el.click());
  await show('.ue-call');
  for (const theme of ['dark', 'light', 'dark']) {
    if (await find('html').getAttribute('data-theme') !== theme) await click('course-nav #theme');
    assert.equal(await find('html').getAttribute('data-theme'), theme);
    await show('.sc-sg.now[data-s="6"]');
    const colors = await page.evaluate(() => {
      const color = (selector, property = 'backgroundColor') => getComputedStyle(document.querySelector(selector))[property];
      return {
        paper: ['.sc-panel', '.sc-stage', '.sc-bar', '.hb', '.ue-call', '#sc-replay'].map(s => color(s)),
        ink: [color('#sc-title', 'color'), color('#sc-replay', 'color'), color('.ue-sc svg text:nth-of-type(2)', 'fill')]
      };
    });
    const bright = rgb => rgb.match(/\d+/g).slice(0, 3).every(n => Number(n) > 180);
    assert(colors.paper.every(c => bright(c) === (theme === 'light')), theme + ' ' + colors.paper);
    assert(colors.ink.every(c => bright(c) === (theme === 'dark')), theme + ' ' + colors.ink);
    if (theme === 'light') {
      assert(await page.evaluate(() => {
        const rect = sel => document.querySelector(sel).getBoundingClientRect();
        return rect('.ue-sc svg text:nth-of-type(2)').right < rect('.ue-sc svg rect').right &&
          rect('.ue-call').bottom < rect('.ue-sc svg line').top;
      }), 'Подпись рекламы или выноска перекрывает рисунок');
      await click('#sc-fs');
      await show('.scene.fs #sc-close');
      assert(await page.evaluate(() => {
        const hud = document.querySelector('.sc-hud').getBoundingClientRect();
        const close = document.querySelector('#sc-close').getBoundingClientRect();
        // На телефоне выход над счётчиками, на большом экране справа от них.
        return hud.width > 0 && close.width > 0 && (close.bottom < hud.top || hud.right < close.left);
      }), 'Кнопка закрытия перекрыла показатели');
      await click('#sc-close');
    }
  }
  assert.deepEqual(errors, []);
  await page.context().close();
  console.log('Дизайн и навигация, ' + width + ' px — OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 1366]) await check(browser, width);
    await require('./test_survey.cjs')(browser);
    await require('./test_stats.cjs')(browser);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
