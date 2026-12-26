// После сборки сайта — node tools/test_ux_p2.cjs [--catalog].
// Проверки работают с локальными файлами. Буфер обмена и прогресс изолированы.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const site = path.resolve(__dirname, '../site');
const lessons = require('../engine/course.json').blocks.flatMap(b => b.topics.flatMap(t => t.pages)).filter(p => p.file);
const origin = 'http://localhost';
const errors = [];

async function fresh(browser, width) {
  const page = await browser.newPage({ viewport:{width, height:830}, reducedMotion:'reduce', hasTouch:width < 600 });
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push([page.url(), e.message]));
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), target = path.resolve(site, url.pathname.slice(1));
    if (url.origin !== origin || !target.startsWith(site + path.sep) || !fs.existsSync(target)) return route.abort();
    return route.fulfill({ path:target });
  });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value:{writeText:async text => { window.copied = text; }}
  }));
  return page;
}

async function go(page, file) {
  await page.goto(origin + '/' + file);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function fit(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
}

async function checkCode(page, lesson) {
  await go(page, lesson.file + '.html');
  const stats = await page.evaluate(async () => {
    const counts = {examples:0, wide:0, questions:0, wideQuestions:0};
    const blocks = [...document.querySelectorAll('[data-code] pre.code, .check[data-q] pre.code')];
    for (const pre of blocks) {
      for (let d = pre.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    for (const pre of blocks) {
      const box = pre.parentElement, sample = box.hasAttribute('data-code');
      const wrap = box.querySelector('.code-wrap'), text = pre.textContent;
      const wide = pre.scrollWidth > pre.clientWidth;
      counts[sample ? 'examples' : 'questions']++;
      const fail = why => { throw Error(PAGE.id + '/' + (box.dataset.code || box.dataset.q) + ' ' + why); };
      if (!pre.clientWidth || !wrap || wide !== !!wrap.offsetWidth) fail('видимость переноса');
      if (!wide) continue;
      counts[sample ? 'wide' : 'wideQuestions']++;
      const input = wrap.querySelector('input');
      input.click();
      if (pre.scrollWidth > pre.clientWidth || text !== pre.textContent) fail('перенос');
      if (document.documentElement.scrollWidth > innerWidth + 1) fail('ширина страницы');
      if (sample) {
        window.copied = null;
        box.querySelector('[data-cc]').click();
        if (window.copied !== PAGE.code[box.dataset.code].code) fail('копирование');
      }
      input.click();
      if (pre.scrollWidth <= pre.clientWidth || text !== pre.textContent) fail('отмена');
    }
    return counts;
  });
  await fit(page);
  return stats;
}

async function catalog(browser, width) {
  const total = {};
  // Освобождаем страницы с тяжёлыми сценами и историю навигации по ходу обхода.
  const batchSize = 24;
  for (let start=0; start<lessons.length; start+=batchSize) {
    const page = await fresh(browser, width);
    try {
      for (const lesson of lessons.slice(start, start+batchSize)) {
        const stats = await checkCode(page, lesson);
        for (const [k,v] of Object.entries(stats)) total[k] = (total[k] || 0) + v;
      }
    } finally { await page.context().close(); }
  }
  assert(total.wide && total.examples >= total.wide);
  console.log('Код во всех уроках', width, lessons.length, total);
}

async function program(page, width) {
  await go(page, 'index.html');
  if (width === 390) await page.locator('course-nav #theme').click();
  const control = page.getByRole('switch', {name:'Без уроков на выбор', exact:true});
  assert.equal(await control.isChecked(), false);
  assert.match(await page.locator('.scope').innerText(), /Без уроков на выбор/);
  assert((await page.locator('.scope').boundingBox()).height >= 44);
  await page.evaluate(() => localStorage.setItem('a101-marks', JSON.stringify(Object.keys(A101.catalog))));
  await go(page, 'index.html');
  if (width < 600) await page.locator('.scope').tap();
  else await control.press('Space');
  const core = lessons.filter(p => !p.optional).length;
  assert(await control.isChecked());
  assert.equal(await page.locator('.unit li:not([hidden])').count(), core);
  assert((await page.locator('.route-info').innerText()).includes(String(core)));
  await fit(page);
  await go(page, 'index.html');
  assert(await control.isChecked());
  await page.locator('#module-da > summary').click();
  await page.locator('#allChapters').waitFor();
  await fit(page);
  await page.locator('#showFull').click();
  assert.equal(await control.isChecked(), false);
  assert(await control.evaluate(el => el === document.activeElement));
  assert.equal(await page.locator('.unit li:not([hidden])').count(), lessons.length);
  assert(await page.locator('#showFull').isHidden());
  await page.evaluate(() => localStorage.clear());
}

async function resize(page) {
  const box = page.locator('[data-code]').first(), wrap = box.locator('.code-wrap');
  const pre = box.locator('pre.code');
  assert(await wrap.isVisible());
  await pre.evaluate(el => {el.scrollLeft = 100;});
  await wrap.tap();
  assert(await pre.evaluate(el => !el.scrollLeft && el.scrollWidth <= el.clientWidth));
  await box.locator('[data-cc]').tap();
  assert(await box.evaluate(el => window.copied === PAGE.code[el.dataset.code].code));
  await page.setViewportSize({width:1366, height:830});
  await wrap.locator('input').press('Space');
  await wrap.waitFor({state:'hidden'});
  await page.setViewportSize({width:390, height:830});
  await wrap.waitFor();
}

async function openSection(locate, target) {
  if (!await locate(target).isVisible()) await locate('#meSwitch').click();
  await locate(target).click();
  await locate(target+'[aria-current="page"]').waitFor({state:'attached'});
  await locate('#meContent').waitFor();
}
async function quick(page) {
  const el = s => page.locator(s);
  const setup = async data => {
    await page.evaluate(data => {
      localStorage.clear();
      for (const [k,v] of Object.entries(data)) localStorage.setItem('a101-' + k, k === 'route' ? v : JSON.stringify(v));
    }, data);
    await go(page, 'personal.html');
  };
  const id = () => el('#meQuickOpen').evaluate(a => a.hash.slice(1));
  const open = async () => {
    const target = await id();
    await el('#meQuickOpen').click();
    await el('[data-task="' + target + '"][open]').waitFor();
    assert.equal(await el('[data-task][open]').count(), 1);
    await fit(page);
  };
  await setup({});
  const {shortTasks,paths} = await page.evaluate(() => ({shortTasks:Object.keys(A101.shortTasks),paths:A101.paths}));
  assert.equal(await id(), shortTasks[0]);
  await fit(page);
  if(!await el('#meQuickMore').isVisible()) await el('.me-quick-links summary').click();
  await el('#meQuickMore').click();
  await el('#taskList').waitFor();
  assert.equal(await el('#taskTime').inputValue(), '15');
  assert.equal(await el('#taskStatus').inputValue(), 'new');
  const expected = await page.evaluate(() => Object.keys(A101.tasks).filter(id => A101.tasks[id].level === 1));
  assert.deepEqual(shortTasks, expected);
  assert.equal(await el('#taskCount').innerText(), 'Осталось ' + expected.length + ' из ' + expected.length);
  assert(await page.evaluate(() => Object.values(A101.tasks).filter(t => t.level === 1)
    .every(t => t.action?.trim() && t.downloads.length)), 'Для всех коротких заданий есть действие и файлы');
  const first = shortTasks[0];
  await setup({done:[first]});
  assert.equal(await id(), first, 'Урок прочитан, задание ещё открыто');
  await open();
  await el('[data-practice="' + first + '"]').check();
  assert(await el('[data-task="' + first + '"][open]').isVisible());
  await page.goBack();
  await page.waitForFunction(prev => document.getElementById('meQuickOpen')?.hash !== '#' + prev, first);
  assert.notEqual(await id(), first);
  await openSection(el, '#meTabs a[href="#practice"]');
  await el('#meQuick').waitFor({state:'hidden'});
  await el('[data-action="undo"]').click();
  await openSection(el, '#meTabs a[href="#overview"]');
  await el('#meQuick').waitFor();
  assert.equal(await id(), first);

  await setup({last:{id:'da-3-2'}, recent:[{id:first, at:Date.now()}]});
  assert.equal(await id(), 'da-3-1', 'После JOIN остаёмся в главе SQL');
  await setup({last:{id:'da-3-2'}, practice:['da-3-1'], recent:[{id:first, at:Date.now()}]});
  assert.equal(await id(), first, 'Дальше предлагаем знакомый урок');

  if (page.viewportSize().width === 390) {
    for (const [path, {stages}] of Object.entries(paths)) {
      for (let start=0; start<stages.length; start++) {
        const ids = stages.slice(start).flat().filter(i => shortTasks.includes(i));
        await setup({path, 'path-starts':{[path]:start}});
        assert.equal(await el('#meQuickTask').isVisible(), ids.length>0, path + '/' + start);
        if (ids.length) assert(ids.includes(await id()), path + '/' + start);
        await fit(page);
      }
    }
  }

  const coursePath = 'product', current = 'bi-3-1';
  const position = {id:current, path:coursePath, section:'code'};
  await setup({path:coursePath, last:position, recent:[{id:first, at:Date.now()}]});
  assert.equal(await id(), current);
  await open();
  const file = lessons.find(p => p.id === current).file;
  assert.equal(await el('[data-task][open] .task-bottom a').getAttribute('href'), file + '.html?path=product#code');
  await setup({path:coursePath, last:position, practice:[current]});
  assert.notEqual(await id(), current);
  assert(paths.product.stages.flat().includes(await id()));
  const active = paths.product.stages.slice(2).flat();
  await setup({path:coursePath, 'path-starts':{product:2}, last:{id:'da-3-1',path:coursePath}});
  assert(active.includes(await id()));
  await setup({path:coursePath, practice:paths.product.stages.flat()});
  assert(await el('#meQuickTask').isHidden());
  assert.match(await el('#meQuickHint').innerText(), /выполнили.*маршруте/);
  if(!await el('#meQuickMore').isVisible()) await el('.me-quick-links summary').click();
  await el('#meQuickMore').click();
  await el('[data-task]').first().waitFor();
  await setup({path:'analyst', 'path-starts':{analyst:paths.analyst.stages.length-1}});
  assert(await el('#meQuickTask').isHidden());
  assert.match(await el('#meQuickHint').innerText(), /нет коротких заданий/);

  const optional = lessons.find(p => p.optional && shortTasks.includes(p.id));
  await setup({route:'core', last:{id:optional.id}});
  const offered = await id();
  assert(!lessons.find(p => p.id === offered).optional);
  await setup({practice:shortTasks});
  assert(await el('#meQuickTask').isHidden());
  assert.match(await el('#meQuickHint').innerText(), /задания курса/);
  if(!await el('#meQuickMore').isVisible()) await el('.me-quick-links summary').click();
  await el('#meQuickMore').click();
  await el('[data-task].done').first().waitFor();
  assert.equal(await el('#taskStatus').inputValue(), 'done');
  await fit(page);
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320,390,1366]) {
      const page = await fresh(browser, width);
      await program(page, width);
      await quick(page);
      await checkCode(page, lessons.find(p => p.id === 'da-11-2'));
      await checkCode(page, lessons.find(p => p.id === 'da-3-2'));
      if (width === 390) await resize(page);
      await page.context().close();
      console.log(width, 'px — программа, кабинет и перенос кода OK');
    }
    if (process.argv.includes('--catalog')) {
      for (const width of [320,390]) await catalog(browser, width);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
