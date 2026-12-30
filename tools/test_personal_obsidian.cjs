// node tools/test_personal_obsidian.cjs после сборки site/. Только локальная копия в чистом профиле.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const base = 'http://127.0.0.1:8517/analytics-101/';
const site = path.resolve(__dirname, '../site');
const archive = 'obsidian/analytics-101.zip';
const sample = {
  'a101-notes': [
    {key:'test-0001', id:'da-3-2', section:'code', at:1700000000000, quote:'ЛичнаяЦитата',
      text:'Проверить строки\nВтораяСтрока\n![[Файл]] ![x](https://invalid.test/img) %%комментарий%% <iframe>', extra:'ЧужоеПоле'},
    {key:'test-0002', id:'da-3-2', section:'removed-section', at:1700010000000, quote:'', text:'СтараяМысль'}
  ],
  'a101-marks':['bi-1-1','bi-1-1','unknown'],
  'a101-done':['da-3-1'],
  'a101-practice':['de-1-1'],
  'a101-path':'product',
  'a101-last':{id:'da-3-2',section:'code',path:'product'},
  'a101-guest-v1':{private:'ЧужойПрофиль'},
  'da-3-2-answers':{unrelated:'СкрытыйОтвет'}
};

// Проверяем весь ZIP штатным читателем Python, в том числе CRC и неизменность публичных файлов.
async function download(page, book) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#vaultSave').click()]);
  assert.match(file.suggestedFilename(), /\.zip$/i);
  const data = fs.readFileSync(await file.path());
  return JSON.parse(execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), [
    '-X', 'utf8', '-c', `
import io, json, sys, zipfile
from pathlib import PurePosixPath
z = zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None
assert len(z.namelist()) == len(set(z.namelist()))
private = {p.removeprefix('Из кабинета/'):z.read(p).decode('utf8') for p in z.namelist()
           if p.startswith('Из кабинета/') and not p.endswith('/')}
other = {p:z.getinfo(p).CRC for p in z.namelist() if not p.startswith('Из кабинета/')}
if sys.argv[1]:
    with zipfile.ZipFile(sys.argv[1]) as orig:
        assert other == {p:orig.getinfo(p).CRC for p in orig.namelist()}
    names = [PurePosixPath(p).stem for p in z.namelist() if p.endswith('.md')]
    assert len(names) == len({name.casefold() for name in names})
    for note in private.values():
        for link in note.split('[[')[1:]:
            assert link.split(']]')[0].split('|')[0] in names, link
else:
    assert not other
print(json.dumps(private))
`, book ? path.join(site, archive) : ''
  ], {input:data, encoding:'utf8'}));
}

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:850}, reducedMotion:'reduce', serviceWorkers:'block'});
  const el = s => page.locator(s), errors = [], requests = [];
  let fail = true;
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    const rel = url.pathname.slice(new URL(base).pathname.length);
    const file = path.resolve(site, rel);
    requests.push(req.url());
    if (req.method() !== 'GET' || !url.href.startsWith(base) || !file.startsWith(site + path.sep)
        || !fs.existsSync(file) || req.postData() || url.search) {
      errors.push(req.url());
      return route.abort();
    }
    if (rel === archive && fail) return route.fulfill({status:503});
    return route.fulfill({path:file});
  });

  await page.goto(base + 'personal.html#obsidian');
  await el('#vaultEmpty').waitFor({state:'visible'});
  assert.ok(await el('#vaultSave').isHidden() || await el('#vaultSave').isDisabled());
  await page.evaluate(data => {
    for (const [key,value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
  }, sample);
  await page.reload();
  const snapshot = () => page.evaluate(keys => keys.map(k => localStorage.getItem(k)), Object.keys(sample));
  const before = await snapshot();
  for (const id of ['Notes','Marks','Progress','Book']) assert.ok(await el('#vault'+id).isChecked(), id);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width);
  requests.length = 0;
  await el('#vaultSave').click();
  await page.waitForFunction(() => !document.querySelector('#vaultSave').disabled &&
    document.querySelector('#vaultStatus').textContent.trim().length);
  assert.deepEqual(requests,[base+archive]);
  fail = false;
  requests.length = 0;
  const full = await download(page, true);
  assert.deepEqual(requests,[base+archive]);
  assert.equal(full['Мои закладки.md'].match(/\[\[BI 1\.1 /g)?.length, 1);
  assert.match(full['Мой прогресс.md'], /\[\[DA 3\.1 /);
  assert.match(full['Мой прогресс.md'], /\[\[DE 1\.1 /);
  assert.match(full['Мой прогресс.md'], /da-3-2-join\.html\?path=product#code/);

  requests.length = 0;
  await el('#vaultOnly').check();
  await el('#vaultMarks').uncheck();
  await el('#vaultProgress').uncheck();
  const notes = await download(page, false);
  assert.deepEqual(requests, []);
  assert.ok(!('Мои закладки.md' in notes) && !('Мой прогресс.md' in notes));
  for (const files of [full, notes]) {
    assert.ok(files['00 Моё обучение.md'] && files['Мои заметки к урокам.md']);
    const entries = Object.keys(files).filter(name => name.startsWith('Заметки/'));
    assert.equal(entries.length,1);
    const article = files[entries[0]];
    for (const s of ['ЛичнаяЦитата','ВтораяСтрока','СтараяМысль','[[DA 3.2 JOIN]]','da-3-2-join.html#code'])
      assert.ok(article.includes(s), s);
    assert.doesNotMatch(JSON.stringify(files), /#removed-section|ЧужоеПоле|ЧужойПрофиль|СкрытыйОтвет/);
    assert.doesNotMatch(article, /!\[\[|!\[x\]|%%|<iframe>/);
  }
  await el('#vaultNotes').uncheck();
  assert.ok(await el('#vaultSave').isDisabled());
  await el('#vaultProgress').check();
  const progress = await download(page, false);
  assert.deepEqual(Object.keys(progress).sort(), ['00 Моё обучение.md','Мой прогресс.md']);
  assert.doesNotMatch(JSON.stringify(progress), /СтараяМысль|ЛичнаяЦитата|Мои закладки/);
  await el('#vaultNotes').check();
  await el('#vaultMarks').check();
  await el('#vaultAgent').check();
  assert.ok(!await el('#vaultNotes').isChecked() && !await el('#vaultMarks').isChecked());
  const context = async () => {
    const [file] = await Promise.all([page.waitForEvent('download'), el('#vaultSave').click()]);
    assert.equal(file.suggestedFilename(),'analytics-101-context.json');
    const body = fs.readFileSync(await file.path(),'utf8');
    assert.doesNotMatch(body,/ЧужоеПоле|ЧужойПрофиль|СкрытыйОтвет|removed-section|test-0001/);
    return JSON.parse(body);
  };
  const limited = await context();
  assert.ok(!('notes' in limited) && !('bookmarks' in limited));
  assert.deepEqual(limited.progress.completed,['da-3-1']);
  assert.deepEqual(limited.progress.next,{id:'da-3-2',section:'code'});
  await el('#vaultNotes').check();
  await el('#vaultMarks').check();
  await el('#vaultProgress').uncheck();
  await el('#agentPreview summary').click();
  await page.waitForFunction(() => document.querySelector('#agentJson').textContent.includes('СтараяМысль'));
  const shared = await context();
  assert.ok(!('progress' in shared));
  assert.equal(shared.notes.length,2);
  assert.deepEqual(shared.bookmarks,['bi-1-1']);
  assert.deepEqual(JSON.parse(await el('#agentJson').textContent()),shared);
  assert.equal(await el('#agentJson iframe').count(),0);
  assert.deepEqual(requests, []);
  assert.deepEqual(await snapshot(), before);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [375,1280]) await check(browser,width);
    console.log('Экспорт личных данных в Obsidian · 375 и 1280 px · OK');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
