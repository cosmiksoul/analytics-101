// Run from test_design.cjs in the same isolated, read-only browser context.
const assert = require('node:assert/strict');

module.exports = async function checkWelcome(page, width) {
  const find = s => page.locator(s);
  const click = s => find(s).click();
  const href = s => find(s).evaluate(a => {
    const target = new URL(a.href);
    const root = new URL('.', location.href);
    return target.href.startsWith(root.href) ? target.href.slice(root.href.length) : target.href;
  });
  const storage = () => page.evaluate(() => JSON.stringify({...localStorage}));
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Горизонтальная прокрутка при ширине ' + width);
  const mobile = width <= 760;
  const menu = width < 915 ? 'phone' : 'help';
  await click('course-nav [aria-controls="' + menu + '"]');
  await find('course-nav #' + menu + ' a[href="start.html"]').waitFor({state:'visible'});
  await page.keyboard.press('Escape');
  const first = await href('#start');
  const before = await storage();
  await click('.intro-guide');
  await find('.badges-row svg').first().waitFor();
  assert.equal(new URL(page.url()).pathname.split('/').pop(), 'start.html');
  assert.equal(await href('#lesson .after>a'), first);
  assert.match(await find('main').innerText(), /«Завершить урок»/);
  assert.equal(await href('.begin .accent'), first);
  assert(await find('.journey img').evaluate(img => img.naturalWidth > 0));
  await fits();
  await click('.welcome .btn');
  const jump = async name => {
    if (mobile) await click('.tour-menu');
    const target = '#tour-links a[href="#' + name + '"]';
    await click(target);
    await page.waitForSelector(target + '[aria-current="location"]', {state:'attached'});
    assert(await find('#' + name + ' h2').evaluate(h =>
      h.getBoundingClientRect().top >= document.querySelector('.tour').getBoundingClientRect().bottom));
    if (mobile) assert.equal(await find('.tour-menu').getAttribute('aria-expanded'), 'false');
    await fits();
  };
  if (mobile) {
    await click('.tour-menu');
    await page.keyboard.press('Escape');
    assert(await find('#tour-links').isHidden());
  }
  for (const [source, right, wrong] of [[0, 6066, 6740], [1, 6740, 6066]]) {
    await find('#source-choice button').nth(source).click();
    assert.equal(await find('.verdict').getAttribute('data-result'), null);
    await click('.answers [value="' + wrong + '"]');
    assert.equal(await find('.verdict').getAttribute('data-result'), 'wrong');
    await click('.answers [value="' + right + '"]');
    assert.equal(await find('.verdict').getAttribute('data-result'), 'right');
    assert.equal(await find('.orders b').evaluateAll(nodes =>
      nodes.reduce((sum, b) => sum + Number(b.textContent.replace(/\s/g, '')), 0)), right);
  }
  await jump('badges');
  assert.equal(await href('#my-badges'), 'personal.html#badges');
  for (const button of await find('[data-prize]').all()) {
    await button.click();
    assert.equal(await find('.show-prize strong').textContent(), await button.getAttribute('aria-label'));
    assert.equal(await find('.badges-row [aria-pressed=true]').count(), 1);
    assert(await find('.show-prize svg').isVisible());
    await fits();
  }
  await jump('account');
  for (const [i, url] of ['index.html#progress', 'personal.html?auth=signup', 'index.html#progress'].entries()) {
    await find('.storage button').nth(i).click();
    assert.equal(await href('.storage-info a:visible'), url);
    assert(await page.evaluate(() => {
      const current = document.querySelector('.storage [aria-pressed=true]');
      return getComputedStyle(current).color === getComputedStyle(document.querySelector('.welcome .btn')).color;
    }), 'Текст выбранного способа сохранения должен оставаться видимым');
    await fits();
  }
  await jump('route');
  const routes = await page.evaluate(() => window.A101.routes);
  assert.equal(await find('#career option').count(), Object.keys(routes).length);
  for (const [key, route] of Object.entries(routes)) {
    await find('#career').selectOption(key);
    assert.deepEqual(await find('.planner li').allTextContents(), route.stages.slice(0, 3));
    assert.equal(await href('#open-route'), 'paths.html#' + key);
  }
  await jump('practice');
  for (const [i, url] of ['practice.html#catalog', 'sql.html', 'ltv.html', 'cases.html?case=payments',
                          'practice.html#book-payments'].entries()) {
    await find('.ladder button').nth(i).click();
    assert.equal(await href('.lab-examples a:visible'), url);
    assert(await find('.lab-examples [data-figure] svg:visible').isVisible());
    await fits();
  }
  assert.equal(await storage(), before, 'Знакомство изменило профиль');
  await jump('route');
  await click('#open-route');
  assert.equal(await find('#pathSelect').inputValue(), Object.keys(routes).at(-1));
  console.log('Знакомство с учебником, ' + width + ' px — OK');
};
