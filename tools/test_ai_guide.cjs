// После полной сборки — node tools/test_ai_guide.cjs. Блокноты и чаты не открываем.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { blocks } = require('../engine/course.json');
const notebooks = require('../engine/notebooks.json');
const site = path.resolve(__dirname, '../site');
const guide = pathToFileURL(path.join(site, 'notebooks.html')).href;
const lessons = blocks.flatMap(b => b.topics.flatMap(t => t.pages.filter(p => p.file).map(p => ({
  module: b.key, id: p.id, file: p.file + '.html', num: p.num, title: p.title,
  url: notebooks[b.key + '-' + t.n]?.url || null
}))));

function checkLinks() {
  const home = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.match(home, /id="faq"[\s\S]*?href="notebooks\.html"/);
  for (const { id, file, url } of lessons) {
    assert.ok(url, id);
    const html = fs.readFileSync(path.join(site, file), 'utf8');
    assert.ok(html.includes('type="text/markdown" href="agents/lessons/' + id + '.md"'), id);
    assert.ok(html.includes('data-ai="agent"'), id);
    const href = 'href="notebooks.html?lesson=' + id + '"';
    assert.ok(html.slice(html.indexOf('id="aiMenu"'), html.indexOf('</header>')).includes(href), id + ' · меню');
    assert.ok(html.slice(html.indexOf('<article '), html.indexOf('</article>')).includes(href), id + ' · урок');
  }
}

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(5000);
  await page.route(/^https?:/, route => {
    errors.push(route.request().url());
    return route.abort();
  });
  // Не меняем системный буфер обмена.
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { window.copied = text; } }
  }));
  const el = sel => page.locator(sel);
  const layout = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), width + ' px');
  await page.goto(guide);
  assert.equal(await el('#guideLesson').inputValue(), 'bi-11-3');
  const text = await el('main').innerText();
  for (const name of ['NotebookLM', 'Claude', 'ChatGPT', 'Gemini']) assert.ok(text.includes(name), name);
  const warning = el('.ai-intro .ai-caution');
  assert.ok(await warning.isVisible());
  assert.match(await warning.innerText(), /Блокнот может ошибаться[\s\S]*NotebookLM[\s\S]*источника/);
  assert.ok((await warning.boundingBox()).y < (await el('a[href="#request"]').boundingBox()).y);
  const nav = width < 915 ? 'phone' : 'help';
  await el('course-nav [aria-controls="' + nav + '"]').click();
  if (nav === 'phone') await el('course-nav [aria-controls="phone-help"]').click();
  assert.ok(await el('course-nav #' + nav + ' a[href="notebooks.html"]').isVisible());
  if (nav === 'phone') await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await el('course-nav #theme').click();
  await el('a[href="#request"]').click();
  assert.equal(await el('#guideNotebook').getAttribute('target'), '_blank');
  assert.equal(await el('script[src*="course-sync"]').count(), 0);
  await layout();
  assert.ok(await el('.ai-scale').evaluate(scale => {
    const threshold = scale.querySelector('.ai-limit').getBoundingClientRect();
    const end = scale.querySelector('.ai-end').getBoundingClientRect();
    return threshold.right + 4 <= end.left || end.bottom < threshold.top;
  }), 'Деление и подпись порога должны читаться раздельно');
  const toggle = async (field, values, output) => {
    const results = new Set();
    for (const value of values) {
      const key = '[data-' + field + '="' + value + '"]';
      await el(key).click();
      assert.equal(await el(key).getAttribute('aria-pressed'), 'true');
      assert.equal(await el('[data-' + field + '][aria-pressed=true]').count(), 1);
      results.add(await el(output).evaluate(node => node.value || node.textContent));
    }
    assert.equal(results.size, values.length, field);
  };
  await toggle('threshold', ['15', '10'], '#guideVerdict');
  assert.match(await el('#guideVerdict').innerText(), /^Нет.*10%/);
  await toggle('goal', ['hint', 'practice', 'review'], '#guidePrompt');
  await el('#guideCopy').click();
  assert.equal(await page.evaluate(() => window.copied), await el('#guidePrompt').inputValue());
  await el('#agentGoal').selectOption('route');
  assert.ok((await el('#agentPrompt').inputValue()).includes('https://cosmiksoul.github.io/analytics-101/llms.txt'));
  await el('#agentGoal').selectOption('lesson');
  await el('[data-agent-mode="folder"]').click();
  assert.ok((await el('#agentPrompt').inputValue()).includes('lessons/bi-11-3.md'));
  await el('#agentCopy').click();
  assert.equal(await page.evaluate(() => window.copied), await el('#agentPrompt').inputValue());
  await el('#agentGoal').selectOption('review');
  assert.ok((await el('#agentPrompt').inputValue()).includes('analytics-101-context.json'));
  assert.ok(await el('#agentContext').isVisible());
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw Error('blocked'); }; });
  await el('#guideCopy').click();
  assert.match(await el('#guideStatus').innerText(), /вручную/);
  await el('#agentCopy').click();
  assert.match(await el('#agentStatus').innerText(), /вручную/);
  assert.ok(await el('#agentPrompt').evaluate(t => t.selectionEnd - t.selectionStart === t.value.length));
  assert.ok(await el('#guidePrompt').evaluate(t => t.selectionEnd - t.selectionStart === t.value.length));
  await layout();

  const last = lessons.at(-1);
  await page.goto(guide + '?lesson=' + last.id);
  assert.equal(await el('#guideModule').inputValue(), last.module);
  assert.equal(await el('#guideLesson').inputValue(), last.id);
  assert.equal(await el('#guideNotebook').getAttribute('href'), last.url);
  await page.goto(guide + '?lesson=unknown');
  assert.equal(await el('#guideLesson').inputValue(), 'bi-11-3');
  assert.match(await el('#guideStatus').innerText(), /11\.3/);
  // Меняем все значения в самой странице, без сотен переходов между файлами.
  const failures = await page.evaluate(rows => {
    const select = (node, value) => {
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const module = document.querySelector('#guideModule');
    const lesson = document.querySelector('#guideLesson');
    return rows.filter(p => {
      if (module.value !== p.module) select(module, p.module);
      select(lesson, p.id);
      const prompt = document.querySelector('#guidePrompt').value;
      return lesson.value !== p.id || !prompt.includes(p.num) || !prompt.includes(p.title) ||
        !document.querySelector('#agentPrompt').value.includes('agents/lessons/' + p.id + '.md') ||
        document.querySelector('#guideNotebook').getAttribute('href') !== p.url ||
        document.querySelector('#guideNotebook').hidden !== !p.url ||
        document.querySelector('#guideReturn').pathname.split('/').pop() !== p.file;
    }).map(p => p.id);
  }, lessons);
  assert.deepEqual(failures, []);
  await layout();
  await page.goto(pathToFileURL(path.join(site,'da-3-2-join.html')).href);
  await el('#aiBtn').click();
  await el('[data-ai="agent"]').click();
  const copied = await page.evaluate(() => window.copied);
  assert.ok(copied.includes('https://cosmiksoul.github.io/analytics-101/agents/lessons/da-3-2.md'));
  assert.doesNotMatch(copied,/Мои ответы|Мой ответ|file:\/\/|localhost/);
  assert.deepEqual(errors, []);
  await page.context().close();
  console.log('Гайд по ИИ, %d px — %d уроков, %d блокнотов', width, lessons.length, new Set(lessons.map(p => p.url).filter(Boolean)).size);
}

(async () => {
  checkLinks();
  const browser = await chromium.launch();
  try {
    for (const width of [320, 375, 1366]) await check(browser, width);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
