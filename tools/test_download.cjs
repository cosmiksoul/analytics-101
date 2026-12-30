// После сборки site/ — node tools/test_download.cjs. Внешние запросы запрещены.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const site = path.resolve(__dirname, '../site');
const lesson = 'da-3-2-join';
const zip = 'analytics-101-module-da.zip';
const archive = path.join(site, 'obsidian', zip);
const standalone = pathToFileURL(path.resolve(__dirname, '../dist/standalone/', lesson + '.html'));

async function download(page, selector, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()]);
  assert.equal(file.suggestedFilename(), filename);
  return fs.readFileSync(await file.path());
}

async function markdown(page) {
  await page.locator('#mdCopy').waitFor({ state: 'visible' });
  const text = (await download(page, '#mdDownload', lesson + '.md')).toString('utf8');
  assert.match(text, /^# JOIN\r?\n/);
  assert.match(text, /^\| --- \|/m, 'В Markdown потеряна таблица');
  assert.equal(await page.locator('#mat [download$=".md"]').count(), 1);
  for (const part of ['```sql', '## Вопросы для самопроверки', '## Глоссарий', '## Источники',
                      'https://cosmiksoul.github.io/analytics-101/' + lesson + '.html', 'CC BY-NC-SA', 'MIT']) {
    assert.ok(text.includes(part), 'В Markdown пропущено ' + part);
  }
  assert.doesNotMatch(text, /Мои ответы на вопросы|Мой ответ:|Что сейчас на интерактивах/);
}

async function check(browser, base, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'fonts.googleapis.com') return route.abort();
    if ((url.href === standalone.href || url.href === base + 'obsidian/' + zip) && req.method() === 'GET') return route.continue();
    const file = path.resolve(site, url.pathname.slice(base.pathname.length));
    if (req.method() !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname) ||
        !file.startsWith(site + path.sep) || !fs.existsSync(file)) {
      errors.push(req.url());
      return route.abort();
    }
    return route.fulfill({ path: file });
  });

  await page.goto(base + lesson + '.html#materials');
  await markdown(page);
  await page.locator('#obsidianDownload').click();
  await page.waitForURL(base + 'download.html#module-da');
  assert.equal(await page.locator('.vault-row[download]').count(), 13);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Переполнение на ' + width);
  const bytes = await download(page, '#module-da', zip);
  assert.ok(bytes.equals(fs.readFileSync(archive)), 'Архив модуля не совпадает со сборкой');

  await page.goto(base + 'paths.html#product');
  await page.locator('#pathDownload').click();
  await page.waitForURL(base + 'download.html#path-product');
  assert.equal(await page.locator('#path-product').getAttribute('href'), 'obsidian/analytics-101-path-product.zip');

  await page.goto(standalone.href + '#materials');
  await markdown(page);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  // Chromium загружает ZIP по ссылке download вне перехвата page.route.
  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' || req.url !== '/analytics-101/obsidian/' + zip) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/zip' });
    fs.createReadStream(archive).pipe(res);
  });
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const base = new URL('http://127.0.0.1:' + server.address().port + '/analytics-101/');
    for (const width of [375, 1280]) await check(browser, base, width);
    console.log('Markdown, Obsidian и маршруты · 375 и 1280 px · OK');
  } finally {
    server.close();
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
