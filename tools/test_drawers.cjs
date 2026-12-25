// Проверка с клавиатуры на страницах урока и оглавления после сборки site/.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const base = process.env.A101_TEST_URL || pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;
const lesson = 'da-3-2-join.html#code';
const errors = [];

async function check(browser,width) {
  const page = await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*',r => r.request().url().startsWith(base) && r.request().method()==='GET'
    ? r.continue() : r.abort());
  const el = selector => page.locator(selector);
  const press = key => page.keyboard.press(key);
  const focused = selector => el(selector).evaluate(node => node === document.activeElement);
  const open = async (id,btn) => {
    await el(btn).focus();
    await press('Enter');
    assert.equal(await el(btn).getAttribute('aria-expanded'),'true');
    assert.ok(await focused(id+'X'));
    assert.equal(await el(id).getAttribute('aria-modal'),'true');
    assert.ok(await el('main').evaluate(e => !!e.closest('[inert]')));
    const count = await el(id).evaluate(node => node.querySelectorAll('a,button,input,summary').length);
    for(const key of ['Shift+Tab','Tab']) {
      let n = 0;
      do {
        await press(key);
        assert.ok(await el(id).evaluate(node => node.contains(document.activeElement)),id+' '+key);
        assert.ok(++n <= count+2, 'Фокус не вернулся к кнопке закрытия');
      } while (!await focused(id+'X'));
      assert.ok(n > 3);
    }
  };
  async function closed(id,btn) {
    assert.equal(await el(btn).getAttribute('aria-expanded'),'false');
    assert.ok(await focused(btn));
    assert.ok(await el(id).evaluate(node=>node.inert));
    assert.ok(await el('#scrim').isHidden());
    assert.equal(await el('main').evaluate(e=>e.closest('[inert]')),null);
  }
  await page.goto(new URL(lesson,base).href);
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>JSON.parse(localStorage['a101-last']||'{}').section==='code');
  const top = await page.evaluate(()=>scrollY);
  await open('#prog','#progBtn');
  await el('#jn-new').focus();
  await press('Enter');
  await el('.jn-dialog[open] textarea').waitFor();
  await press('Escape');
  await el('.jn-dialog').waitFor({state:'detached'});
  assert.ok(await focused('#jn-new'));
  assert.ok(await el('#prog.open').isVisible());
  await press('Escape');
  await closed('#prog','#progBtn');
  assert.equal(await page.evaluate(()=>scrollY),top);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['a101-last']).section),'code');
  if (width > 980) {
    await el('#progBtn').click();
    await page.mouse.click(10,250);
    await closed('#prog','#progBtn');
    assert.ok(!await el('#side').evaluate(n=>n.inert));
  } else {
    await open('#side','#menuBtn');
    await press('Escape');
    await closed('#side','#menuBtn');
    assert.equal(await page.evaluate(()=>scrollY),top);
    await press('Enter');
    await el('#side #onpage a').first().click();
    assert.ok(await el('#scrim').isHidden());
    assert.ok(!page.url().endsWith('#code'));
  }
  await el('.rights-link[rel="privacy-policy"]').last().focus();
  await press('Tab');
  assert.equal(await el('#prog :focus,#side[inert] :focus').count(),0);
  if (width <= 980) {
    await page.goto(new URL('course.html#da',base).href);
    await open('#side','#menuBtn');
    await page.mouse.click(width-5,200);
    await closed('#side','#menuBtn');
    await press('Enter');
    await el('#side .blocks a[data-mod="bi"]').click();
    await el('#m-bi').waitFor();
    assert.ok(await el('#scrim').isHidden());
    await el('#menuBtn').click();
    await page.setViewportSize({width:1100,height:820});
    await el('#scrim').waitFor({state:'hidden'});
    assert.ok(await el('#side').evaluate(n=>!n.inert && !n.hasAttribute('aria-modal')));
    await page.setViewportSize({width,height:820});
    await page.waitForFunction(()=>document.getElementById('side').inert);
    await el('#menuBtn').click();
    await el('#sideX').click();
    await closed('#side','#menuBtn');
  }
  await page.close();
  console.log(width,'px · клавиатура, вложенная заметка, чтение и закрытие панелей OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for(const width of [320,390,1366]) await check(browser,width);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
