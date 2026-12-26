// После полной сборки: node tools/test_review_transfer.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const base = process.env.A101_TEST_URL || pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;
const id = 'da-3-2';
const answers = ['Исчезнет из отчёта', '6', 'В ON вместе с условием по номеру филиала',
  'Первый не вернёт строк, второй вернёт 7 и 9', 'Соединить справочники через CROSS JOIN', '1 500 ₽', '7'];
const errors = [];

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(12000);
  await page.route('https://**', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  page.on('pageerror', e => errors.push(String(e)));
  const el = s => page.locator(s);
  const read = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const today = () => page.evaluate(() => {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  });
  const fit = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth + 1), 'Страница шире экрана');
  const focused = selector => el(selector).evaluate(node => document.activeElement === node);
  const go = file => page.goto(new URL(file, base).href);
  await go('review.html');
  const { quiz, file } = await page.evaluate(id => ({
    quiz: A101.quizzes[id], file: A101.lessons[id].file + '.html'
  }), id);
  assert.equal(Object.keys(quiz).length, answers.length);
  await go(file);
  for (const [k, q] of Object.entries(quiz)) {
    const index = (q.correct + 1) % q.options.length;
    await el('.check[data-q="' + k + '"] [data-i="' + index + '"]').click();
  }
  const first = await read(id + '-answers');
  assert.equal(Object.keys(first).length, answers.length);
  await el('#myMistakes').click();
  await el('#trainingSize').selectOption('10');
  assert.equal(await el('[data-retry]').count(), answers.length);
  await el('#startReview').click();
  const toggle = el('#switchExample');
  const heading = el('#reviewBody h2');
  const options = el('[data-choice]');
  const seen = new Set();
  for (let n = 0; n < answers.length; n++) {
    const k = 'q' + (n + 1);
    const original = quiz[k];
    assert.equal(await heading.textContent(), original.text);
    assert.ok(await page.getByRole('button', { name: 'Решить на новом примере' }).isVisible());
    assert.ok((await toggle.boundingBox()).height >= 44);
    const before = await read('a101-repeats');
    await toggle.focus();
    await page.keyboard.press('Enter');
    assert.ok(await focused('#reviewBody h2'));
    assert.notEqual(await heading.textContent(), original.text);
    seen.add(await heading.textContent());
    assert.ok(await page.getByRole('button', { name: 'Вернуться к вопросу из урока' }).isVisible());
    await fit();
    if (n === 0) {
      await toggle.click();
      assert.equal(await heading.textContent(), original.text);
      assert.equal(await el('#reviewBody code').count(), original.code ? 1 : 0);
      await toggle.click();
    }
    assert.deepEqual(await read('a101-repeats'), before);
    const labels = await options.evaluateAll(nodes => nodes.map(node => node.lastChild.textContent));
    assert.equal(new Set(labels).size, 4);
    const correct = labels.indexOf(answers[n]);
    assert.ok(correct >= 0, k);
    // В первой задаче ошибаемся. Остальные решаем верно.
    await options.nth(n === 0 ? (correct + 1) % labels.length : correct).click();
    assert.ok(await focused('#reviewFeedback'));
    assert.ok(await toggle.isDisabled());
    assert.equal(await el('[data-choice]:enabled').count(), 0);
    assert.equal(await el('[data-choice].correct').count(), 1);
    assert.equal(await el('[data-choice].correct').getAttribute('data-choice'), String(correct));
    assert.equal(await el('[data-choice].incorrect').count(), n === 0 ? 1 : 0);
    assert.equal(await el('.review-answer a').getAttribute('href'), file + '?from=review#' + original.section[0]);
    assert.ok((await el('.review-answer p').first().textContent()).length > 45);
    const saved = await read('a101-repeats');
    assert.deepEqual(saved, { ...before, [id + ':' + k]: { step: n ? 1 : 0, due: (await today()) + (n ? 1 : 0) } });
    // Повторная доставка события после блокировки кнопок не меняет попытку.
    await options.nth(n ? (correct + 1) % labels.length : correct).dispatchEvent('click');
    assert.deepEqual(await read('a101-repeats'), saved);
    await fit();
    await el('#reviewFeedback button').click();
  }
  assert.equal(seen.size, answers.length);
  assert.equal(await heading.textContent(), 'Верных ответов — 6 из 7');
  await el('#reviewBody button').click();
  await page.reload();
  await el('#startReview').click();
  assert.equal(await heading.textContent(), quiz.q1.text);
  await options.nth(quiz.q1.correct).click();
  const saved = await read('a101-repeats');
  assert.deepEqual(saved[id + ':q1'], { step: 1, due: (await today()) + 1 });
  assert.equal(Object.keys(saved).length, 7);
  assert.deepEqual(await read(id + '-answers'), first);
  await page.close();
  console.log('Повторение JOIN на новых примерах, ' + width + ' px — OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 1366]) await check(browser, width);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
