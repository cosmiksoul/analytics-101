// После сборки site/ — node tools/test_curators.cjs. Письма не отправляем.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const course = require('../engine/course.json');
const root = path.resolve(__dirname, '../site');
const base = process.env.A101_TEST_URL || pathToFileURL(root + path.sep).href;
assert(base.endsWith('/'), 'A101_TEST_URL должен заканчиваться на /');
const modules = course.blocks.filter(b => b.ready);
const first = modules[0];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function checkLinks() {
  const page = read('curators.html');
  assert(!page.includes('course-sync.js'));
  assert(page.includes('Читатель увидит в уроке пример из вашей практики и ссылку на ваш профиль в LinkedIn.'));
  let total = 0, open = 0;
  for (const b of modules) {
    for (const t of b.topics) {
      for (const p of t.pages.filter(p => p.file)) {
        const html = read(p.file + '.html');
        const available = !b.curator && !t.curator && !p.curator;
        const links = html.match(/href="curators\.html[^"]*"/g) || [];
        assert.equal(links.length, Number(available), p.id);
        if (available) {
          const url = new URL(links[0].split('"')[1].replaceAll('&amp;', '&'), base);
          assert.equal(url.searchParams.get('module'), b.key, p.id);
          assert.equal(url.searchParams.get('chapter'), t.n, p.id);
          const position = html.indexOf(links[0]);
          assert(position > html.indexOf('</article>') && position < html.indexOf('<footer class="rights">'), p.id);
          open++;
        }
        total++;
      }
    }
  }
  console.log('Уроков', total, 'приглашений', open);
}

async function check(browser, width) {
  const context = await browser.newContext({ viewport: {width, height: 840}, reducedMotion:'reduce' });
  const errors = [];
  const page = await context.newPage();
  const el = sel => page.locator(sel);
  const click = async sel => {
    await el(sel).click();
    if (sel.includes('curator')) await el('#book').waitFor();
  };
  const go = file => page.goto(new URL(file, base).href);
  const fit = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), page.url());
  const draft = async () => new URL(await el('#openMail').getAttribute('href'));
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  await page.route('**/*', route => {
    const req = route.request();
    if (req.method() === 'GET' && req.url().startsWith(base)) return route.continue();
    errors.push(req.method() + ' ' + req.url().split('?')[0]);
    return route.abort();
  });
  await page.addInitScript(() => Object.defineProperty(navigator,'clipboard', {
    value:{writeText: async text => { window.copiedText = text; }}
  }));
  await go('index.html');
  assert.equal(await el('#sample + .curator-home a[href="curators.html"]').count(), 1);
  await click('.curator-home a');
  await el('#book').waitFor();
  await fit();
  const neutral = async () => {
    assert.equal(await el('#book').inputValue(), '');
    assert(await el('#chapter').isHidden());
    assert.equal((await draft()).searchParams.get('body'), 'Здравствуйте, Константин! Хочу обсудить кураторство в «Аналитике 101».');
  };
  await neutral();
  assert.equal(await el('#book option').count(), modules.length+2);
  const heights = [];
  const card = el('#tip article:visible');
  const checkCard = async () => {
    const content = await el('#tip').boundingBox();
    assert(Math.abs(content.width - (await card.boundingBox()).width) < 1);
    // В базовых стилях есть всплывающая подсказка, её правила не должны затрагивать карточки.
    await card.locator('a').click({trial:true, timeout:2500});
  };
  await checkCard();
  await click('course-nav #theme');
  assert.equal(await el('html').getAttribute('data-theme'), 'dark');
  await checkCard();
  for (const b of modules) {
    await neutral();
    const link = new URL(await card.locator('a').getAttribute('href'), base);
    const filename = link.pathname.split('/').pop();
    assert(filename.startsWith(b.key + '-') && fs.existsSync(path.join(root, filename)), filename);
    assert.equal(link.searchParams.get('from'), 'curators');
    heights.push((await el('#tip').boundingBox()).height);
    await fit();
    await click('#next');
  }
  assert(Math.max(...heights)-Math.min(...heights) <= 1);
  await el('#next').press('ArrowLeft');
  assert.equal(await card.getAttribute('data-module'), modules.at(-1).key);
  await neutral();
  await click('#next');
  await click('.actions .primary');
  assert.equal(new URL(page.url()).hash, '#contact');
  await el('#details').fill('Пример из практики. SQL & BI + 10%');
  await el('#book').selectOption('all');
  assert(await el('#chapter').isHidden());
  assert((await draft()).searchParams.get('body').includes('всего учебника'));
  await click('#copyText');
  assert.equal(await page.evaluate(() => window.copiedText), (await draft()).searchParams.get('body').replace(/\r/g,''));
  // Глава из другого модуля должна пережить восстановление формы браузером.
  const picked = modules.find(m => m.key === 'ai');
  const topic = picked.topics.find(t => t.n === '16');
  const note = 'Работаю в поддержке.\nПример & 10% + BI';
  await el('#book').selectOption(picked.key);
  await el('#chapter').selectOption(topic.n);
  await el('#details').fill(note);
  const expected = (await draft()).href;
  assert(new URL(expected).searchParams.get('subject').includes(topic.name));
  assert(!JSON.stringify(await page.evaluate(() => history.state)).includes('Работаю в поддержке'));
  await click('course-nav .brand:visible');
  await page.waitForURL(/\/index\.html$/);
  await page.goBack();
  await el('#greeting').waitFor();
  await page.waitForFunction(href => document.getElementById('openMail')?.href === href, expected);
  assert.equal(await el('#book').inputValue(), picked.key);
  assert.equal(await el('#chapter').inputValue(), topic.n);
  assert.equal(await el('#chapter option').nth(1).textContent(), '1. ' + picked.topics[0].name);
  assert.equal(await el('#details').inputValue(), note);
  await click('#next');
  await click('#copyText');
  assert.equal(await page.evaluate(() => window.copiedText), new URL(expected).searchParams.get('body').replace(/\r/g,''));
  assert.equal((await draft()).href, expected);
  await page.goForward();
  await page.waitForURL(/\/index\.html$/);
  await page.goBack();
  await page.waitForFunction(href => document.getElementById('openMail')?.href === href, expected);
  // Имитируем восстановление поля без input. Не запускаем почтовый клиент.
  await el('#details').evaluate(e => { e.value += ' (уточнение)'; });
  await el('#openMail').evaluate(a => a.addEventListener('click', e => e.preventDefault(), { once:true }));
  await click('#openMail');
  assert.equal((await draft()).searchParams.get('body'), new URL(expected).searchParams.get('body') + ' (уточнение)');
  await click('#copyText');
  assert.equal(await page.evaluate(() => window.copiedText), (await draft()).searchParams.get('body').replace(/\r/g,''));
  await el('#book').selectOption(first.key);
  assert.equal(await el('#chapter').inputValue(), 'all');
  assert.equal(await el('#chapter option').nth(1).textContent(), '1. ' + first.topics[0].name);
  await el('#book').selectOption('');
  await el('#details').fill('');
  await neutral();
  await go('course.html#' + first.key);
  for (const b of modules) {
    if (b.curator) continue;
    await go('course.html#' + b.key);
    const link = '#m-' + b.key + ' .curator-link';
    await el(link).waitFor();
    assert.equal(await el('.curator-link:visible').count(), 1);
    assert((await el('.toc-tools:visible').boundingBox()).height <= 90);
    await fit();
    await click(link);
    assert.equal(await el('#book').inputValue(), b.key);
    assert.equal(await el('#chapter').inputValue(), 'all');
    assert.equal(await el('#chapter option').count(), b.topics.filter(t => t.pages.some(p => p.file)).length + 1);
    assert((await draft()).searchParams.get('body').includes('модуля'));
    const topic = b.topics.find(t => !t.curator && t.pages.some(p => p.file && !p.curator));
    if (!topic) continue;
    const lesson = topic.pages.find(p => p.file && !p.curator);
    await go(lesson.file + '.html');
    await click('.curator-link');
    await fit();
    assert.equal(await el('#book').inputValue(), b.key);
    assert.equal(await el('#chapter').inputValue(), topic.n);
    await click('#next');
    assert.equal(await el('#book').inputValue(), b.key);
    assert.equal(await el('#chapter').inputValue(), topic.n);
    const mail = await draft();
    assert.equal(mail.protocol, 'mailto:');
    assert.equal(mail.pathname, 'cosmiksoul@gmail.com');
    assert(mail.searchParams.get('body').includes(topic.name));
  }
  await go('curators.html?module=missing&chapter=88');
  await neutral();
  assert.equal(await el('html').getAttribute('data-theme'), 'dark');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Кураторы, три входа, примеры и черновик, ' + width + ' px — OK');
}

(async () => {
  if (!process.env.A101_TEST_URL) checkLinks();
  const browser = await chromium.launch();
  try { for (const w of [320,1366]) await check(browser,w); }
  finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
