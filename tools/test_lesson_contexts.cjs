// После полной сборки сайта. Файлы и HTTP проверяются в чистых профилях Chromium.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../site');
const base = process.env.A101_TEST_URL || pathToFileURL(root + path.sep).href;
const course = require('../engine/course.json');
const pages = course.blocks.flatMap(b => b.topics.flatMap(t => t.pages)).filter(p => p.file);
const files = new Map(pages.map(p => [p.id, p.file]));
const destinations = new Set(files.values());

function coverage() {
  const unique = new Set();
  const sources = new Map();
  let total = 0;
  for (const {key} of course.blocks) {
    for (const {background, lessons} of require('../engine/contexts/' + key + '.json')) {
      for (const [id, detail] of Object.entries(lessons)) {
        const words = (background + ' ' + detail).split(/\s+/).length;
        assert.ok(words >= 40 && words <= 80, id + ' · слов ' + words);
        assert.ok(!unique.has(detail), 'Повтор условия ' + id);
        unique.add(detail);
        sources.set(id, [background, detail]);
      }
    }
  }
  assert.equal(sources.size, pages.length);
  for (const {id, file} of pages) {
    const html = fs.readFileSync(path.join(root, file + '.html'), 'utf8');
    assert.equal(html.split('id="context"').length, 2, id);
    assert.ok(html.indexOf('class="meta-row"') < html.indexOf('id="context"') &&
      html.indexOf('id="context"') < html.indexOf('<section data-sec="idea"'), id);
    const block = html.match(/<details class="lesson-context"[^>]* open>(.*?)<\/details>/s)?.[1];
    assert.ok(block?.includes('Контекст задачи</summary>'), id);
    const esc = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
      .replaceAll('"','&quot;').replaceAll("'", '&#x27;');
    for (const text of sources.get(id)) assert.ok(block.includes('<p>' + esc(text) + '</p>'), id);
    const text = html.slice(html.indexOf('<h1>'), html.indexOf('<section class="sources"'))
      .replace(/<[^>]+>/g, '').replaceAll('&nbsp;', ' ');
    assert.doesNotMatch(text, /(?:прошл|предыдущ)[а-яё]*\s+(?:урок|глав|стать)[а-яё]*(?=\s|[.,])/iu, id);
    for (const [, target, label] of html.matchAll(/<a class="lesson-ref" href="(.+?)\.html\?from=context"[^>]*>([^<]+)<\/a>/g)) {
      assert.ok(destinations.has(target) && target !== file, id + ' → ' + target);
      const [,mod,chapter,num] = label.replaceAll('&nbsp;', ' ').match(/(?:([A-Z]{2}|TEAM)\s+)?(\d+)\.(\d+)$/);
      assert.equal(target, files.get([mod?.toLowerCase() || id.split('-')[0],chapter,num].join('-')), id);
      total++;
    }
    const md = fs.readFileSync(path.join(root, 'materials', file, file + '.md'), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(md.includes(['## Контекст задачи', ...sources.get(id)].join('\n\n')), file);
    assert.doesNotMatch(md, /file:\/\/\/|\.html\?from=context/, file);
  }
  console.log(pages.length, 'врезок и Markdown,', total, 'ссылок в тексте');
}

async function reader(browser, opts = {}) {
  const pg = await browser.newPage({ viewport: {width: 1280, height: 900}, ...opts });
  pg.setDefaultTimeout(15000);
  await pg.route('https://**', route => route.abort());
  pg.on('pageerror', e => errors.push(e.message));
  return pg;
}
const errors = [];
const go = (pg, id, query = '') => pg.goto(base + files.get(id) + '.html' + query);
async function state(pg, expected) {
  const box = pg.locator('details#context');
  assert.equal(await box.evaluate(el => el.open), expected, pg.url());
  assert.equal(await box.locator('p').first().isVisible(), expected, pg.url());
}
async function follow(pg, selector, id) {
  await Promise.all([pg.waitForURL(u => u.pathname.endsWith('/' + files.get(id) + '.html')),
    pg.locator(selector).first().click()]);
}

async function adaptive(browser) {
  const pg = await reader(browser);
  await go(pg, 'da-1-1');
  await state(pg, true);
  await follow(pg, '.page-end .next', 'da-1-2');
  await state(pg, false);
  await pg.locator('#context summary').press('Enter');
  await state(pg, true);
  await pg.locator('#context summary').press('Space');
  await state(pg, false);
  await pg.reload();
  await state(pg, false);
  await pg.evaluate(() => localStorage.setItem('a101-recent',
    JSON.stringify([{id:'da-1-2', at:Date.now()-8*86400000}])));
  await pg.reload();
  await state(pg, true);
  await go(pg, 'da-1-2', '#context');
  await state(pg, true);
  await go(pg, 'da-1-2', '');
  await follow(pg, '[data-page="da-1-4"] a', 'da-1-4');
  await state(pg, true);
  await follow(pg, '.page-end .next', 'da-2-1');
  await state(pg, true);
  await go(pg, 'ml-10-4');
  await follow(pg, '.page-end .next', 'ml-10-5');
  await state(pg, true); // другой сюжет в той же главе
  await go(pg, 'bi-3-1');
  await go(pg, 'da-11-5', '?path=product');
  await follow(pg, '.page-end .next', 'bi-3-1');
  await state(pg, true); // маршрут меняет модуль даже при недавнем визите
  await go(pg, 'da-12-3');
  await pg.waitForFunction(() => JSON.parse(localStorage['a101-last'] || '{}').id === 'da-12-3');
  await pg.locator('.prepare summary').click();
  await follow(pg, '.prepare a[href^="da-12-2-"]', 'da-12-2');
  await state(pg, true);
  assert.equal(await pg.evaluate(() => JSON.parse(localStorage['a101-last']).id), 'da-12-3');
  await go(pg, 'de-3-2');
  await pg.waitForFunction(() => JSON.parse(localStorage['a101-last'] || '{}').id === 'de-3-2');
  await follow(pg, '.lesson-ref[href^="da-3-3-"]', 'da-3-3');
  await state(pg, true);
  assert.equal(await pg.evaluate(() => JSON.parse(localStorage['a101-last']).id), 'de-3-2');
  await pg.evaluate(() => localStorage.setItem('a101-route','core'));
  await go(pg, 'bi-11-2');
  await follow(pg, '.page-end .next', 'bi-11-4');
  await state(pg, false);
  await pg.evaluate(() => { window.dispatchEvent(new Event('beforeprint')); });
  await state(pg, true);
  await pg.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });
  await state(pg, false);
  await pg.close();
}

async function screens(browser) {
  const pg = await reader(browser);
  for (const [width, id] of [[320,'ai-16-3'],[390,'ml-2-2'],[768,'bi-3-2'],[1366,'de-9-3']]) {
    await pg.setViewportSize({width, height: 840});
    await go(pg,id);
    await state(pg,true);
    const metrics = await pg.locator('#context').evaluate(box => [
      box.getBoundingClientRect().right, box.scrollWidth - box.clientWidth,
      box.querySelector('summary').getBoundingClientRect().height]);
    assert.ok(metrics[0] <= width && !metrics[1] && metrics[2] >= 44, id + ' ' + metrics);
    await pg.locator('#context summary').click();
    await state(pg,false);
  }
  await pg.close();
  const locked = await reader(browser);
  await locked.addInitScript(() => {
    for (const key of ['localStorage','sessionStorage']) Object.defineProperty(window, key,
      {get(){throw new DOMException('Storage blocked','SecurityError');}});
  });
  await go(locked,'bi-3-2');
  await state(locked,true);
  await locked.locator('#context summary').click();
  await state(locked,false);
  await locked.close();
  const offline = await reader(browser,{javaScriptEnabled:false});
  await go(offline,'da-12-3');
  assert.ok(await offline.locator('#context p').first().isVisible());
  await offline.close();
}
(async()=>{
  coverage();
  const browser = await chromium.launch();
  try {
    await adaptive(browser);
    await screens(browser);
    assert.deepEqual(errors,[]);
    console.log('OK · чтение подряд, смена сюжета и модуля, перерыв, переходы, печать, клавиатура, запрет хранения и режим без JS');
  } finally { await browser.close(); }
})().catch(err=>{ console.error(err); process.exitCode = 1; });
