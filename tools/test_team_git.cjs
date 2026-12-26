// После сборки выполните node tools/test_team_git.cjs из корня проекта.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const base = pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;

async function checkReport(lab, test) {
  const runs = [
    ['A', '16', '10,2 мин', '51 мин ÷ 5', 'Р1, Р2, Р3, Р4, Р6'],
    ['A', '15', '9 мин', '36 мин ÷ 4', 'Р1, Р2, Р3, Р4'],
    ['B', '15', '12 мин', '60 мин ÷ 5', 'Р1, Р2, Р3, Р4, Р5'],
    ['B', '16', '12,5 мин', '75 мин ÷ 6', 'Р1, Р2, Р3, Р4, Р5, Р6']
  ];
  for (const [version, date, mean, formula, visits] of runs) {
    await lab.click(version);
    await lab.click(date);
    assert.deepEqual(await lab.values(), [mean, visits]);
    assert.ok((await lab.box.innerText()).includes(formula));
    if (version === 'A' && date === '15') await lab.feedback(/Совпало с письмом Нины/);
  }
  for (const [id, expected, reason] of [
    ['Р5', [false, false, true, true], /только в версию B/],
    ['Р6', [false, true, false, true], /Вчерашняя выгрузка его не содержит/],
    ['Р1', [true, true, true, true], /обеих выгрузках/]
  ]) {
    await test.click(id);
    assert.deepEqual((await test.values()).map(v => v === 'Входит'), expected);
    await test.feedback(reason);
  }
}

async function checkCommit(lab, test) {
  const files = 'report.sql, check.sql';
  const all = files + ', visits.csv';
  assert.ok(await lab.button('commit').isDisabled());
  await lab.click('branch');
  await lab.click('query');
  await lab.click('test');
  await lab.click('stage');
  assert.deepEqual(await lab.values(), [all, all, 'Исходный коммит']);
  await lab.feedback(/В индекс попала выгрузка/);
  assert.ok(await lab.button('commit').isDisabled());
  await lab.click('remove');
  assert.deepEqual(await lab.values(), [all, files, 'Исходный коммит']);
  assert.ok(await lab.button('commit').isEnabled());
  await lab.click('commit');
  assert.deepEqual(await lab.values(), [all, 'Нет файлов', 'Новый коммит']);
  assert.match(await lab.box.locator('.tm4-card').last().innerText(), /report\.sql, check\.sql/);
  await lab.feedback(/CSV остался на диске/);
  assert.ok(await lab.button('commit').isDisabled());

  const diff = () => test.box.locator('pre').innerText();
  assert.match(await diff(), /\+ORDER BY hour;/);
  await test.click('index');
  assert.match(await diff(), /GROUP BY hour/);
  assert.match(await diff(), /check\.sql/);
  assert.doesNotMatch(await diff(), /ORDER BY/);
  await test.feedback(/Сортировки здесь пока нет/);
  await test.click('add');
  assert.match(await diff(), /\+ORDER BY hour;/);
  await test.click('work');
  assert.equal(await diff(), 'Нет изменений');
  await test.feedback(/Индекс теперь совпадает/);
}

async function checkMerge(lab, test) {
  const included = widget => widget.box.locator('.tm4-line.tm4-in b').allTextContents();
  assert.deepEqual(await included(lab), ['Р2', 'Р3']);
  await lab.click('hour');
  await lab.feedback(/талон в 19:00 попадёт в оба часа/);
  await lab.click('open');
  assert.deepEqual(await included(lab), ['Р2']);
  assert.equal(await lab.box.locator('pre').innerText(), 'WHERE ticket_at >= :start AND ticket_at < :end GROUP BY hour;');
  await lab.feedback(/Обе правки сохранены.*63 минуты/);
  await lab.click('none');
  await lab.feedback(/потеряется разбивка/);
  assert.doesNotMatch(await lab.box.locator('pre').innerText(), /GROUP BY/);

  await test.click('20');
  assert.deepEqual(await test.values(), ['63 мин', '9 мин']);
  assert.deepEqual(await included(test), ['Р2', 'Р3']);
  await test.click('none');
  assert.deepEqual(await test.values(), ['36 мин']);
  await test.feedback(/Без группировки/);
  await test.click('hour');
  await test.click('closed');
  assert.deepEqual(await included(test), ['Р1', 'Р2', 'Р3']);
  assert.deepEqual(await test.values(), ['6 мин', '36 мин']);
  await test.click('19');
  assert.deepEqual(await included(test), ['Р1']);
  await test.feedback(/Р1 попал в 18-й час/);
  await test.click('ticket');
  assert.deepEqual(await included(test), ['Р2']);
}

async function widget(page, name) {
  const box = page.locator('[data-w="' + name + '"]');
  const button = id => box.locator('[data-choice="' + id + '"]');
  const initial = await box.innerText();
  const buttons = () => box.locator('[data-choice]').evaluateAll(nodes =>
    nodes.map(node => [node.dataset.choice, node.disabled, node.getAttribute('aria-pressed')]));
  const original = await buttons();
  return {
    box, button,
    click: id => button(id).click(),
    values: () => box.locator('.tm4-card b').allTextContents(),
    async feedback(pattern) {
      const status = box.locator('[role=status]');
      assert.ok(await status.isVisible());
      assert.match(await status.innerText(), pattern);
    },
    async reset() {
      await box.locator('[data-reset]').click();
      assert.equal(await box.innerText(), initial);
      assert.deepEqual(await buttons(), original);
    }
  };
}

async function checkQuestions(page) {
  const questions = page.locator('.check[data-q]');
  assert.equal(await questions.count(), 5);
  for (const question of await questions.all()) {
    const id = await question.getAttribute('data-q');
    const data = await page.evaluate(key => PAGE.questions[key], id);
    const correct = data.opts.findIndex(option => option[1]);
    const wrong = id === 'q1' || id === 'q4';
    await question.locator('.choice').nth(wrong ? (correct + 1) % 3 : correct).click();
    const explanation = question.locator(wrong ? '.fb.no' : '.fb.ok');
    assert.ok(await explanation.isVisible(), id);
    const message = await explanation.innerText();
    assert.ok(message.includes(data.why), id);
    if (wrong) assert.ok(message.includes(data.opts[correct][0]), id);
  }
  const answer = page.locator('#team-practice ~ details').first();
  assert.ok(!await answer.locator('p').first().isVisible());
  await answer.locator('summary').click();
  assert.ok(await answer.locator('p').first().isVisible());
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1366]) {
      for (const [i, check] of [checkReport, checkCommit, checkMerge].entries()) {
        const id = 'team-4-' + (i + 1);
        const file = require('../pages/' + id + '/meta.json').file;
        const context = await browser.newContext({viewport:{width, height:844}, reducedMotion:'reduce', serviceWorkers:'block'});
        const errors = [];
        try {
          await context.route('**/*', route => {
            const request = route.request();
            return request.method() === 'GET' && request.url().startsWith(base) ? route.continue() : route.abort();
          });
          const page = await context.newPage();
          page.setDefaultTimeout(10000);
          page.on('pageerror', error => errors.push(error.message));
          await page.goto(base + file + '.html');
          assert.equal(await page.evaluate(() => PAGE.id), id);
          const lab = await widget(page, 'lab');
          const test = await widget(page, 'test');
          await check(lab, test);
          await lab.reset();
          await test.reset();
          await checkQuestions(page);
          assert.deepEqual(errors, []);
          console.log(id, width, 'OK');
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
