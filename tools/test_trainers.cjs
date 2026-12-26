// После сборки site/. Обе вкладки работают в изолированном контексте Playwright.
// Тренажёры заменены локальной заглушкой, внешних запросов нет.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const site = path.resolve(__dirname, '../site');
const { tasks: sql } = require('../site/warpbook.json');
const { tasks: ltv, scenario } = require('../site/ltv.json');
const origin = 'https://trainers.test';
const course = origin + '/analytics-101/';

async function check(browser, width, height) {
  const context = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce'});
  const errors = [];
  context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  context.setDefaultTimeout(10000);
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'file:') return route.continue();
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/warpbook/' || url.pathname === '/retention-calculator/') {
      const kind = url.pathname === '/warpbook/' ? 'sql' : 'ltv';
      return route.fulfill({contentType:'text/html; charset=utf-8', body:
        '<!doctype html><button id="complete">Отметить решение</button><script>' +
        'document.getElementById("complete").onclick=()=>{' +
        'const id=new URL(location.href).searchParams.get("task");' +
        'localStorage.setItem("a101-' + kind + '-ok-"+id,"1");};</script>'});
    }
    const relative = decodeURIComponent(url.pathname.replace(/^\/analytics-101\//, ''));
    const file = path.resolve(site, relative);
    if (file.startsWith(site + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile())
      return route.fulfill({path:file});
    return route.abort();
  });
  const page = await context.newPage();
  const el = s => page.locator(s);
  for (const [kind, tasks] of [['sql',sql], ['ltv',ltv]]) {
    const file = kind + '.html';
    await page.goto(course + file);
    assert.equal(await el('#task-count').innerText(), 'Решено 0 из ' + tasks.length);
    assert.equal(await el('.trainer-warning').count(), 0, 'Предупреждение только для file:');
    for (const [index, task] of tasks.entries()) {
      await page.goto(course + file + '?task=' + task.id + '&path=analyst');
      await el('#launch').waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await el('#task h2').innerText(), task.title);
      assert.equal(await el('.trainer-brief p').count(), 2);
      assert.match(await el('.trainer-brief').innerText(), /Данные[\s\S]*Ответ/);
      assert.ok(await el('.trainer-help').isVisible());
      assert.equal(await el('#launch').getAttribute('target'), '_blank');
      assert.match(await el('#launch').getAttribute('rel'), /noopener/);
      const box = await el('#launch').boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= height,
        kind + ' ' + task.id + ' · запуск виден без прокрутки ' + width + '×' + height);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const before = await el('.trainer-brief').evaluate(node =>
        Boolean(node.compareDocumentPosition(document.getElementById('launch')) & Node.DOCUMENT_POSITION_FOLLOWING));
      assert.ok(before, 'Формат ответа должен предшествовать запуску');
      if (kind === 'sql') {
        assert.ok(await el('#launch').evaluate(node =>
          Boolean(node.compareDocumentPosition(document.querySelector('.lab-code')) & Node.DOCUMENT_POSITION_FOLLOWING)));
        assert.match(await el('.trainer-check').innerText(), /порядок столбцов/);
        const brief = await el('.trainer-brief').innerText();
        if (task.id === 'receipts' || task.id === 'audit') {
          for (const field of ['items','payments','"order"']) assert.ok(brief.includes(field), task.id + ' ' + field);
          if (task.id === 'audit') for (const field of ['orders','total','amount']) assert.ok(brief.includes(field));
        }
      } else {
        const brief = await el('.trainer-brief').innerText();
        if (task.id === 'payback') assert.match(brief, /24/);
        if (task.id === 'channel') for (const c of scenario.channels) assert.ok(brief.includes(c.name));
        assert.ok(!brief.includes(task.success), 'Формат ответа не раскрывает решение');
      }
      const lesson = await el('.lab-lesson').getAttribute('href');
      assert.ok(lesson.endsWith('?path=analyst'), 'Возврат к уроку сохраняет маршрут');
      const [trainer] = await Promise.all([context.waitForEvent('page'), el('#launch').click()]);
      await trainer.locator('#complete').waitFor();
      const launch = new URL(trainer.url());
      assert.equal(launch.pathname, kind === 'sql' ? '/warpbook/' : '/retention-calculator/');
      assert.equal(launch.searchParams.get('task'), task.id);
      if (kind === 'ltv') assert.equal(launch.searchParams.get('path'), 'analyst');
      await trainer.locator('#complete').click();
      await page.waitForFunction(n => document.getElementById('task-count').textContent.startsWith('Решено ' + n + ' из'), index + 1);
      assert.match(await el('#task-status').innerText(), /Решено/);
      await trainer.close();
    }
    await el('#all-solved').waitFor({state:'visible'});
    assert.match(await el('#all-solved').innerText(), /Все задания решены/);
    assert.equal(await el('#task-count').innerText(), 'Решено ' + tasks.length + ' из ' + tasks.length);
  }
  // Открытие с диска предупреждает о границе синхронизации.
  for (const kind of ['sql','ltv']) {
    await page.goto(pathToFileURL(path.join(site, kind + '.html')).href);
    assert.match(await el('.trainer-warning').innerText(), /не синхронизироваться/);
    await el('#launch').waitFor();
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log('SQL/LTV', width + '×' + height, 'OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    assert.equal(sql.length, 17);
    assert.equal(ltv.length, 6);
    for (const [w,h] of [[1280,720],[390,844]]) await check(browser,w,h);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
