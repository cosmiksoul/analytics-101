// После сборки: node tools/test_progress.cjs [--catalog].
// Проверка сайта по HTTP в чистых профилях: задайте A101_TEST_URL с завершающим слешем.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const course = require('../engine/course.json');
const lessons = course.blocks.flatMap(b => b.topics.flatMap(t => t.pages)).filter(p => p.file);
const core = lessons.filter(p => !p.optional);
const ml = core.filter(p => p.id.startsWith('ml-'));
const base = process.env.A101_TEST_URL || pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;
const url = file => new URL(file, base).href;
const file = id => lessons.find(p => p.id === id).file + '.html';
const errors = [];

async function fresh(browser, width) {
  const page = await browser.newPage({viewport: {width, height: 820}, reducedMotion: 'reduce', acceptDownloads: true});
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(40000);
  page.on('pageerror', err => errors.push([page.url(), err.message]));
  await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  return page;
}
const read = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const fit = page => page.evaluate(() => {
  for (const e of document.querySelectorAll('html,dialog[open]')) {
    if (e.scrollWidth > e.clientWidth + 1) throw Error('Переполнение ' + e.tagName + ' ' + e.scrollWidth);
  }
});
async function navigation(browser, width) {
  const page = await fresh(browser, width);
  const el = s => page.locator(s);
  const go = file => page.goto(url(file));
  await go('index.html');
  assert.equal(await el('[data-lesson]').count(), lessons.length);
  const catalog = await page.evaluate(() => window.A101.catalog);
  assert.equal(Object.keys(catalog).length, lessons.length);
  await el('[data-route-toggle]').check();
  assert.equal(await el('.unit li:not([hidden])').count(), core.length);
  assert.equal(await el('#module-ml .unit:not([hidden])').count(), 12);
  assert.ok((await el('.route-info').innerText()).includes(String(core.length)));
  await fit(page);
  await go('course.html#ml-09');
  assert.ok(await el('#m-ml .route-alert').isVisible());
  assert.equal(await el('#m-ml .lesson:not([hidden])').count(), ml.length);
  await el('#m-ml [data-route-toggle]').uncheck();
  assert.ok(await el('#t-ml-09').isVisible());
  assert.ok(await el('#t-ml-09').evaluate(e => e.getBoundingClientRect().top < innerHeight));
  const optional = 'ml-9-1';
  await el('[data-mark="' + optional + '"]').click();
  await el('[data-page="' + optional + '"]').check();
  await el('[data-page="ml-1-1"]').check();
  await el('#m-ml [data-route-toggle]').check();
  assert.ok(await el('#t-ml-09').isHidden());
  assert.equal(await el('#m-ml .prog').innerText(), 'пройдено 1 из ' + ml.length);
  assert.equal(await el('.side-mod[data-mod="ml"] .marks a').count(), 1);
  await fit(page);

  const first = ml.find(p => p.num.startsWith('10.'));
  const prev = ml[ml.indexOf(first)-1];
  await go(prev.file + '.html');
  assert.equal(await el('.page-end .next').getAttribute('href'), first.file + '.html');
  await el('.page-end .next').click();
  await page.waitForURL(url(first.file + '.html'));
  assert.equal(await el('.page-end .prev').getAttribute('href'), prev.file + '.html');
  assert.equal(await el('.toc [data-unit]:not([hidden])').count(), 12);
  await el('#progBtn').click();
  assert.equal(await el('#progN').innerText(), '1/' + ml.length);
  assert.equal(await el('.prog-t:not([hidden])').count(), 12);
  await el('#prog [data-route-toggle]').uncheck();
  assert.equal(await el('#progN').innerText(), '2/64');
  await el('#prog [data-route-toggle]').check();
  await el('#progMarks a').click();
  await page.waitForURL(url(file(optional)));
  await el('#progBtn').click();
  assert.ok((await el('#routeHint').innerText()).includes('на выбор'));
  await el('#progX').click();
  await go('index.html');
  await el('#favorites').click();
  assert.ok(await el('[data-lesson="' + optional + '"]').isVisible());
  await el('#clearProgram').click();
  assert.ok(await el('[data-lesson="' + optional + '"]').isHidden());

  const id = 'bi-1-1', src = file(id), answerKey = id + '-answers';
  await go(src);
  await el('.check[data-q="q1"] [data-i="0"]').click();
  await el('.check[data-q="q2"] [data-i="1"]').click();
  await el('h2#code').evaluate(e => e.scrollIntoView());
  const onCode = () => page.waitForFunction(() => JSON.parse(localStorage['a101-last']).section === 'code');
  await onCode();
  await el('#progBtn').click();
  await el('#progX').click();
  await onCode();
  await go(file('bi-1-2') + '#term-t1');
  await go('index.html');
  assert.equal(await el('#resume').getAttribute('href'), src + '#code');
  assert.equal(await el('#restart').getAttribute('href'), src);
  await fit(page);
  await el('#resume').click();
  await page.waitForURL(url(src + '#code'));
  await onCode();
  const top = await el('h2#code').evaluate(e => e.getBoundingClientRect().top);
  assert.ok(top >= 50 && top < 190, 'Положение раздела ' + top);
  await el('#progBtn').click();
  await el('#prog a[href="index.html#progress"]').click();
  await el('#progress[open]').waitFor();
  await fit(page);
  const download = page.waitForEvent('download');
  await el('#downloadProgress').click();
  const data = JSON.parse(await fs.readFile(await (await download).path(), 'utf8'));
  assert.deepEqual(data.last, {id, section:'code'});
  assert.deepEqual(data.answers[id], {q1:0, q2:1});
  assert.deepEqual(data.bookmarks, [optional]);
  assert.deepEqual(data.completed, [optional, 'ml-1-1']);
  await page.keyboard.press('Escape');
  await el('#restart').click();
  await page.waitForURL(url(src));
  assert.equal((await read(page, 'a101-last')).section, undefined);
  await page.close();

  const other = await fresh(browser, width);
  const loc = s => other.locator(s);
  await other.goto(url('index.html'));
  await other.evaluate(() => {
    localStorage.setItem(window.A101.storageKey, '["bi-1-1"]');
    localStorage.setItem('a101-marks', '["bi-1-2"]');
    localStorage.setItem('bi-1-1-answers', '{"q1":2}');
  });
  const put = data => loc('#importProgress').setInputFiles({
    name: 'progress.json', mimeType:'application/json', buffer: Buffer.from(JSON.stringify(data))
  });
  await loc('[data-transfer]').click();
  for (const bad of [{...data,version:3}, {...data,answers:{[id]:{q1:4}}},
        {...data,last:{id,section:'no-such-section'}}, {...data,bookmarks:['unknown']}, null]) {
    await put(bad);
    await loc('#importMessage.error').waitFor();
    assert.ok(await loc('#importPreview').isHidden());
    assert.deepEqual(await read(other, course.storageKey), [id]);
  }
  await put(data);
  await loc('#importPreview').waitFor();
  assert.ok(await loc('#takeLast').isChecked());
  await fit(other);
  await loc('#cancelImport').click();
  assert.deepEqual(await read(other, 'a101-marks'), ['bi-1-2']);
  await put(data);
  await loc('#importPreview').waitFor();
  assert.deepEqual(await read(other, answerKey), {q1:2});
  // Если закончилась квота, частично записанный импорт откатывается.
  await other.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v) {
      if (k === 'a101-marks') {
        Storage.prototype.setItem = set;
        throw new DOMException('quota', 'QuotaExceededError');
      }
      return set.call(this, k, v);
    };
  });
  await loc('#mergeProgress').click();
  await loc('#importMessage.error').waitFor();
  assert.deepEqual(await read(other, course.storageKey), [id]);
  assert.deepEqual(await read(other, 'a101-marks'), ['bi-1-2']);
  await loc('#mergeProgress').click();
  assert.deepEqual(await read(other, course.storageKey), [id, optional, 'ml-1-1']);
  assert.deepEqual(await read(other, 'a101-marks'), ['bi-1-2',optional]);
  assert.deepEqual(await read(other, answerKey), {q1:2, q2:1});
  // Урок уже пройден на втором устройстве. После слияния он доступен по ссылке возврата.
  assert.equal(await loc('#resume').getAttribute('href'), file('bi-1-2'));
  assert.equal(await loc('#previousLesson').getAttribute('href'), src + '#code');
  await put(data);
  await loc('#importPreview').waitFor();
  assert.ok(!await loc('#takeLast').isChecked());
  await loc('#mergeProgress').click();
  assert.deepEqual(await read(other, course.storageKey), [id, optional, 'ml-1-1']);
  await loc('#closeProgress').click();
  await loc('#previousLesson').click();
  await other.waitForURL(url(src + '#code'));
  assert.equal(await loc('.check[data-q="q2"] .choice:disabled').count(), catalog[id].choices.q2);
  await other.close();
  console.log(width, 'OK — маршрут, закладки, чтение, экспорт, проверка и слияние');
  return catalog;
}

async function labs(browser, width) {
  const first = await fresh(browser, width);
  const download = async page => {
    const event = page.waitForEvent('download');
    await page.locator('#downloadProgress').click();
    return JSON.parse(await fs.readFile(await (await event).path(), 'utf8'));
  };
  await first.goto(url('index.html'));
  await first.evaluate(() => {
    for (const id of ['march', 'receipts', 'unknown']) localStorage.setItem('a101-sql-ok-' + id, '1');
    for (const id of ['returns','payback','invalid']) localStorage.setItem('a101-ltv-ok-' + id, '1');
    for (const id of ['support','payments','funnel','club','unknown']) localStorage.setItem('a101-wb-done-' + id,'1');
    localStorage.setItem('a101-wb-done-discount', '0');
    localStorage.setItem('a101.warpbook.book.support.work.quackbook.report', 'PRIVATE_WORK');
    localStorage.setItem('a101.warpbook.book.support.review.quackbook.report', 'PRIVATE_REVIEW');
    localStorage.setItem('a101-case-payments', '3');
    localStorage.setItem('a101-case-funnel', '2');
    localStorage.setItem('a101-case-discount', '4');
    localStorage.setItem('a101-case-unknown', '1');
    localStorage.setItem('quackbook.sqlHistory', '["SELECT 42"]');
  });
  await first.locator('[data-transfer]').click();
  const saved = await download(first);
  assert.deepEqual(saved.labs, {sql:['march','receipts'], ltv:['returns','payback'], investigations:['support','funnel','payments'], cases:{payments:3, funnel:2, discount:4}});
  assert.doesNotMatch(JSON.stringify(saved), /SELECT 42|PRIVATE_WORK|PRIVATE_REVIEW/);
  assert.match(await first.locator('#localStats').innerText(), /Задач SQL — 2 · Задач LTV — 2 · Шагов в кейсах — 9 · Исследований — 3/);
  await first.close();

  const page = await fresh(browser, width);
  const el = s => page.locator(s);
  const put = data => el('#importProgress').setInputFiles({
    name:'progress.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(data))
  });
  await page.goto(url('index.html'));
  await page.evaluate(() => {
    localStorage.setItem('a101-sql-ok-march', '1');
    localStorage.setItem('a101-sql-ok-lights', '1');
    localStorage.setItem('a101-ltv-ok-returns', '1');
    localStorage.setItem('a101-ltv-ok-cohort', '1');
    localStorage.setItem('a101-wb-done-funnel', '1');
    localStorage.setItem('a101-wb-done-forecast', '1');
    localStorage.setItem('a101.warpbook.book.support.work.quackbook.report', 'MY_DRAFT');
    localStorage.setItem('a101-case-payments', '1');
    localStorage.setItem('a101-case-funnel', '4');
  });
  await el('[data-transfer]').click();
  for (const labs of [null, {}, {sql:'march',cases:{}}, {sql:['unknown'],cases:{}},
         {sql:[],ltv:['invalid'],cases:{}}, {sql:[],ltv:'payback',cases:{}},
         ...[null, 'support', {}, [false], ['constructor'], ['unknown'], ['support','club']]
           .map(investigations => ({...saved.labs, investigations})),
         ...[{unknown:1},{constructor:1},{payments:-1},{payments:5},{payments:1.5},{payments:'2'}]
           .map(cases => ({sql:[],cases}))]) {
    await put({...saved, labs});
    await el('#importMessage.error').waitFor();
    assert.ok(await el('#importPreview').isHidden());
  }
  await put({...saved,labs:{...saved.labs,investigations:[...saved.labs.investigations,'support']}});
  await el('#importPreview').waitFor();
  assert.match(await el('#importStats').innerText(), /Задач SQL — 1 · Задач LTV — 1 · Шагов в кейсах — 6 · Исследований — 2/);
  await fit(page);
  await el('#cancelImport').click();
  assert.equal(await read(page, 'a101-case-payments'), 1);
  assert.equal(await read(page, 'a101-sql-ok-receipts'), null);
  assert.equal(await read(page, 'a101-wb-done-support'), null);
  await put(saved);
  await el('#importPreview').waitFor();
  // Сбой в середине записи должен отменить и предыдущие изменения.
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v) {
      if (k === 'a101-case-discount') {
        Storage.prototype.setItem = set;
        throw new DOMException('quota', 'QuotaExceededError');
      }
      return set.call(this, k, v);
    };
  });
  await el('#mergeProgress').click();
  await el('#importMessage.error').waitFor();
  assert.equal(await read(page, 'a101-sql-ok-receipts'), null);
  assert.equal(await read(page, 'a101-case-payments'), 1);
  assert.equal(await read(page, 'a101-ltv-ok-payback'), null);
  assert.equal(await read(page, 'a101-wb-done-support'), null);
  assert.equal(await read(page, 'a101-wb-done-payments'), null);
  assert.equal(await read(page, 'a101-wb-done-funnel'), 1);
  await el('#mergeProgress').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('a101.warpbook.book.support.work.quackbook.report')), 'MY_DRAFT');
  const expected = {sql:['march','lights','receipts'], ltv:['returns','cohort','payback'],
    investigations:['support','funnel','payments','forecast'], cases:{payments:3, funnel:4, discount:4}};
  assert.deepEqual((await download(page)).labs, expected);
  for (const data of [saved, {...saved,labs:{...saved.labs,investigations:undefined}}, {...saved,labs:{...saved.labs,ltv:undefined}}, {...saved,labs:undefined,study:undefined}]) {
    await put(data);
    await el('#importPreview').waitFor();
    assert.doesNotMatch(await el('#importStats').innerText(), /Задач SQL|Задач LTV|Шагов в кейсах|Исследований/);
    await el('#mergeProgress').click();
    assert.deepEqual((await download(page)).labs, expected);
  }
  // Пока открыт предпросмотр, в соседней вкладке можно пройти ещё один шаг.
  await put({...saved, labs:{sql:[], cases:{forecast:2}}});
  await el('#importPreview').waitFor();
  await page.evaluate(() => localStorage.setItem('a101-case-forecast', '3'));
  await el('#mergeProgress').click();
  assert.equal(await read(page, 'a101-case-forecast'), 3);
  await page.goto(url('practice.html#investigations'));
  assert.equal(await el('[data-format="books"] .hub-status').innerText(), '4 из 5');
  assert.match(await el('[data-investigate="support"]').innerText(), /Пройдено/);
  assert.doesNotMatch(await el('[data-investigate="discount"]').innerText(), /Пройдено/);
  await page.goto(url('ltv.html?task=payback'));
  assert.match(await el('#task-status').innerText(), /Решено/);
  assert.match(await el('#task-count').innerText(), /Решено 3 из /);
  await page.goto(url('sql.html?task=receipts'));
  assert.match(await el('#task-status').innerText(), /Решено/);
  assert.match(await el('#task-count').innerText(), /Решено 3 из /);
  await page.goto(url('cases.html?case=payments'));
  assert.equal(await el('.step-nav [aria-current]').getAttribute('data-i'), '3');
  await page.goto(url('cases.html?case=discount'));
  assert.ok(await el('.case-report').isVisible());
  await page.close();
  console.log(width, 'OK — SQL, LTV, исследования, кейсы, старые файлы, откат и повторный импорт');
}

// Сверяем границы допустимых вариантов в импорте с реальными интерактивами.
async function checkCatalog(browser, catalog) {
  const queue = [...lessons];
  let total = 0;
  async function check() {
    const page = await fresh(browser, 1280);
    while (queue.length) {
      const item = queue.shift();
      await page.goto(url(item.file + '.html'), {waitUntil:'domcontentloaded'});
      const actual = await page.evaluate(() => ({
        id: window.PAGE.id,
        sections: Object.fromEntries([...document.querySelectorAll('section[data-sec]')]
          .map(s => [s.querySelector('h2').id, s.dataset.title])),
        choices: Object.fromEntries(Object.entries(window.PAGE.questions).map(([q,v]) => [q,v.opts.length]))
      }));
      assert.deepEqual(actual, {id:item.id, ...catalog[item.id]}, item.id);
      total += Object.keys(actual.choices).length;
    }
    await page.close();
  }
  await Promise.all([check(),check()]);
  console.log(lessons.length, 'уроков,', total, 'вопросов, каталог совпадает');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 1366]) {
      await labs(browser, width);
      const catalog = await navigation(browser, width);
      if (width === 1366 && process.argv.includes('--catalog')) await checkCatalog(browser, catalog);
    }
    assert.deepEqual(errors, []);
    // Check cross-device progress only against the local build and a simulated service.
    if (!process.env.A101_TEST_URL && require('node:fs').existsSync(path.join(__dirname, '../site/course-sync.js'))) {
      require('./test_sync_model.cjs');
      await require('./test_sync_position_api.cjs')();
      await require('./test_sync_positions.cjs')(browser);
    }
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
