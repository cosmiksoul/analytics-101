// После сборки выполните node tools/test_team_pilot.cjs [site|dist/standalone].
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..', process.argv[2] || 'site');
const base = pathToFileURL(root + path.sep).href;
const lessons = [1, 2, 3].map(n => require('../pages/team-1-' + n + '/meta.json').file);

async function checkScene(page, lesson) {
  const steps = page.locator('.sc-sg');
  assert.equal(await steps.count(), 8);
  assert.equal(await page.locator('.sc-cb').count(), 4);
  for (let i = 0; i < 8; i++) {
    await steps.nth(i).click();
    const problems = await page.evaluate(async ({i, lesson}) => {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const stage = document.querySelector('.sc-stage');
      const panel = document.querySelector('.sc-panel');
      const svg = stage.querySelector('svg');
      const issues = [];
      const title = PAGE.scene.steps[i].title;
      if (document.querySelector('#sc-title').textContent !== title ||
          !document.querySelectorAll('.sc-sg')[i].classList.contains('now')) {
        issues.push('Не переключился шаг ' + (i + 1));
      }
      if (panel.scrollHeight > panel.clientHeight + 1) issues.push('Текст шага не помещается');
      if (lesson === 3) {
        const filled = stage.querySelectorAll('[data-filled=true]').length;
        if (filled !== Math.min(i, 5)) issues.push('Заполнено полей ' + filled);
      } else if (!svg?.getAttribute('aria-label')?.startsWith(title)) {
        issues.push('Рисунок не соответствует шагу');
      }
      const labels = svg ? svg.querySelectorAll('text') : stage.querySelectorAll(
        '.team-access-head > *, .team-access-message, .team-access-slots span, .team-access-slots b, .team-access-foot'
      );
      const rect = stage.getBoundingClientRect();
      const bounds = [...labels].map(node => ({text: node.textContent, box: node.getBoundingClientRect()}));
      if (!bounds.length) issues.push('Нет подписей');
      for (const [j, {text, box}] of bounds.entries()) {
        if (box.left < rect.left - 1 || box.right > rect.right + 1 ||
            box.top < rect.top - 1 || box.bottom > rect.bottom + 1) issues.push('За краем сцены: ' + text);
        for (const other of bounds.slice(j + 1)) {
          const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
          const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
          if (x > 2 && y > 1.5) issues.push('Наложение: ' + text + ' / ' + other.text);
        }
      }
      return issues;
    }, {i, lesson});
    assert.deepEqual(problems, [], 'Шаг ' + (i + 1) + ' · ' + problems.join(', '));
  }
}

async function checkWidget(box, lesson, name) {
  const status = box.locator('[role=status]');
  const initial = await box.innerText();
  const press = async (field, value) => {
    await box.locator('[data-' + field + '="' + value + '"]').click();
    assert.equal(await box.locator('[data-' + field + '="' + value + '"]').getAttribute('aria-pressed'), 'true');
    assert.ok(await box.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
  };
  if (lesson === 1) {
    const answers = name === 'lab' ? [0, 1, 2, 3, 4] : [1, 2, 2, 0];
    for (const [i, correct] of answers.entries()) {
      await press('step', i);
      await press('choice', (correct + 1) % 3);
      assert.match(await status.innerText(), /Проверьте выбор/);
      await press('choice', correct);
      assert.match(await status.innerText(), new RegExp((i + 1) + ' из ' + answers.length + ' · Верно'));
    }
    await press('step', 0);
    assert.match(await status.innerText(), /Верно/);
  } else if (lesson === 2) {
    const cases = name === 'lab' ? [
      ['19:00', /36 мин ÷ 4 = 9 мин/], ['19:16', /ровно на границе/],
      ['19:17', /60 мин ÷ 5 = 12 мин/], ['end', /60 мин ÷ 5 = 12 мин/]
    ] : [
      ['shift', /Итоги смены.*12 минут/s], ['now', /Выдача к 19:00.*9 минут/s],
      ['wait', /Нужны другие данные.*начале обслуживания/s]
    ];
    for (const [choice, expected] of cases) {
      await press('choice', choice);
      assert.match(await box.innerText(), expected);
      if (name === 'lab') {
        const count = ['19:00', '19:16'].includes(choice) ? 4 : 5;
        assert.equal(await box.locator('.tm-row.tm-in').count(), count);
      }
    }
  } else if (name === 'lab') {
    const fields = {goal: 'staff', scope: 'river', fields: 'ids', access: 'read', plan: 'check'};
    const check = () => box.locator('[data-check]').click();
    await check();
    assert.match(await status.innerText(), /Уточните поле «Цель»/);
    for (const [key, value] of Object.entries(fields)) {
      await box.locator('[data-field="' + key + '"]').selectOption(value);
    }
    await box.locator('[data-field=fields]').selectOption('names');
    await check();
    assert.match(await status.innerText(), /Уточните поле «Поля».*Имена не нужны/);
    await box.locator('[data-field=fields]').selectOption('ids');
    await check();
    assert.match(await status.innerText(), /Заявка готова к согласованию/);
    assert.match(await box.locator('[data-preview]').innerText(), /visit_id, point_id, ticket_at, closed_at/);
  } else {
    for (const [i, correct] of [1, 0, 2].entries()) {
      await press('case', i);
      await press('option', (correct + 1) % 3);
      assert.match(await status.innerText(), /Попробуйте ещё раз/);
      await press('option', correct);
      assert.match(await status.innerText(), /Верно/);
    }
  }
  await box.locator('[data-reset]').click();
  assert.equal(await box.innerText(), initial, 'Сброс ' + name);
  assert.equal(await box.locator('select').evaluateAll(nodes => nodes.filter(n => n.value).length), 0);
}

async function checkDesk(page, id) {
  const lab=page.locator('[data-w=lab]'), test=page.locator('[data-w=test]');
  const initial=await Promise.all([lab.innerText(),test.innerText()]);
  const says=async (block,re)=>assert.match(await block.locator('[role=status]').innerText(),re);
  const set=async (block,values)=>{for(const [i,n] of values.entries())await block.locator('select').nth(i).selectOption(String(n));};
  const move=async (block,value,i=0)=>block.locator('input[type=range]').nth(i).evaluate((x,v)=>{
    x.value=v; x.dispatchEvent(new Event('input',{bubbles:true}));
  },String(value));
  if (id==='3-1'){
    await set(lab,[0,1,1,2,2,3,3,6]);
    await says(lab,/выполним/);
    await set(lab,[1,1,2,2,0,3,3,6]);
    await says(lab,/не останется часа/);
    await set(test,[0,1]); await says(test,/120 минут/);
    await set(test,[1,1]); await says(test,/12:30/);
    await set(test,[1,0]); await says(test,/останется час/);
  } else if(id==='3-2'){
    await set(lab,[0]);
    await lab.locator('[data-lab="2"]').click(); await says(lab,/не хватит/);
    await lab.locator('[data-lab="0"]').click(); await says(lab,/Предупредите/);
    await lab.locator('[data-lab="1"]').click();assert.match(await lab.innerText(),/0 мин/);
    await test.locator('input').nth(0).check(); await says(test,/по нему самому/);
    await test.locator('input').nth(1).check(); await says(test,/48 закрытых/);
    assert.match(await test.innerText(),/89,6%/);
    await test.locator('input').nth(2).check(); await says(test,/ещё не закрыты/);
  } else if(id==='3-3'){
    await move(lab,1000);await says(lab,/Ничья/);
    await move(lab,900);await says(lab,/отдельное окно/); assert.match(await lab.innerText(),/720/);
    await move(lab,90,1);await says(lab,/Впереди уведомления/);assert.match(await lab.innerText(),/810/);
    await set(test,[1,0]);await says(test,/недоступно/);
    await set(test,[0,1]);await says(test,/кассир/);
  } else if(id==='6-2'){
    for(const i of [0,1,2,3,4])await lab.locator('input').nth(i).check();
    await says(lab,/другой набор/);
    await lab.locator('input').nth(2).uncheck(); await says(lab,/Учтены/);
    await says(test,/10,4/);await move(test,70);await says(test,/равны/);
    await move(test,90);await says(test,/11,4/);
  }
  for(const [i,w] of [lab,test].entries()){
    await w.locator('[data-reset]').click();
    assert.equal(await w.innerText(),initial[i]);
  }
}

async function checkQuestions(page) {
  const questions = page.locator('.check[data-q]');
  assert.equal(await questions.count(), 5);
  for (const question of await questions.all()) {
    const id = await question.getAttribute('data-q');
    const data = await page.evaluate(key => PAGE.questions[key], id);
    const options = question.locator('.choice');
    assert.equal(await options.count(), 3);
    const correct = data.opts.findIndex(option => option[1]);
    assert.ok(correct >= 0);
    const answer = id === 'q3' ? (correct + 1) % 3 : correct;
    await options.nth(answer).click();
    const explanation = question.locator(answer === correct ? '.fb.ok' : '.fb.no');
    assert.ok(await explanation.isVisible(), id);
    assert.ok((await explanation.innerText()).includes(data.why), id);
  }
}

async function checkDraft(page, lesson) {
  const panel = page.locator('.team-memo');
  const save = panel.locator('button').first();
  const fields = panel.locator('textarea');
  assert.equal(await fields.count(), 4);
  assert.ok(await save.isDisabled());
  await fields.first().fill('  ');
  assert.ok(await save.isDisabled());
  for (let i=0; i<4; i++) await fields.nth(i).fill('Пункт '+(i+1)+'\nВторая строка');
  assert.match(await panel.locator('[role=status]').innerText(),/4 из 4/);
  const [file] = await Promise.all([page.waitForEvent('download'), save.click()]);
  assert.equal(file.suggestedFilename(), 'team-'+lesson+'-draft.txt');
  const draft = require('node:fs').readFileSync(await file.path(), 'utf8');
  assert.ok(draft.includes(await panel.getAttribute('data-sheet')));
  for (let i=0; i<4; i++) {
    assert.ok(draft.includes((await panel.locator('label').nth(i).innerText()).trim()));
    assert.ok(draft.includes('Пункт '+(i+1)+'\nВторая строка'));
  }
  await file.delete();
  assert.ok(await page.locator('.team-shelf').isHidden());
  await panel.getByRole('button',{name:'Сохранить во вкладке'}).click();
  assert.equal(await page.locator('.team-shelf details').count(),1);
  const md = await page.evaluate(() => {
    let result;
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{result=t}}});
    document.getElementById('mdCopy').click();
    return result;
  });
  assert.ok(md.includes(await fields.first().evaluate(f=>f.labels[0].firstChild.textContent)));
  assert.ok(!md.includes('Вторая строка') && !md.includes('Сохранить во вкладке'));
  if (lesson==='1-3') assert.ok(md.includes('Небольшой магазин. Старший аналитик ведёт и журнал, и отчёт'));
  if (lesson==='4-3' || lesson==='6-3') {
    const snippet = await page.locator('pre[data-snippet]').textContent();
    assert.ok(md.includes(snippet.replace(/^/gm, '    ')), 'В Markdown потерян пример из урока '+lesson);
  }
}

async function checkPreview(browser, width) {
  const page = await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  try {
    await page.goto(base+'team.html');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.tp-ch').count(),6);
    assert.equal(await page.locator('.tp-plan').count(),18);
    assert.deepEqual(await page.locator('.tp-trio a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))), lessons.map(slug=>slug+'.html'));
    for (const [choice, answer] of [['report', /прошлую неделю/],['decision', /дополнительные часы/]]) {
      await page.locator('[data-choice="'+choice+'"]').click();
      assert.match(await page.locator('#tp-reply [role=status]').innerText(),answer);
      await page.locator('#tp-retry').click();
    }
    await page.locator('#tp-expand').click();
    assert.equal(await page.locator('.tp-plan[open]').count(),18);
    assert.equal(await page.locator('.tp-plan dd').count(),18*7);
    for (const theme of ['dark','light']) {
      await page.evaluate(t=>{document.documentElement.dataset.theme=t}, theme);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    }
    await page.locator('#tp-expand').click();
    assert.equal(await page.locator('.tp-plan[open]').count(),0);
    await page.goto(base+'team.html#lesson-3-3');
    await page.locator('#lesson-3-3[open]').waitFor();
    assert.match(await page.locator('#lesson-3-3').innerText(),/960, 800 и 400/);
    if (width===390 || width===1366) {
      await page.goto(base+lessons[0]+'.html#team-practice');
      const memo = page.locator('.team-memo');
      await memo.locator('textarea').first().fill('Передать Олегу <i>итог</i>');
      await memo.getByRole('button',{name:'Сохранить во вкладке'}).click();
      await page.goto(base+lessons[1]+'.html#team-practice');
      const shelf = page.locator('.team-shelf');
      await shelf.locator('summary').click();
      assert.match(await shelf.innerText(),/Передать Олегу <i>итог<\/i>/);
      await page.goto(base+lessons[0]+'.html#team-practice');
      assert.equal(await memo.locator('textarea').first().inputValue(),'Передать Олегу <i>итог</i>');
      await shelf.locator('summary').click();
      await shelf.getByRole('button',{name:'Убрать из папки'}).click();
      assert.ok(await shelf.isHidden());
      await page.goto(base+'course.html#team');
      await page.locator('#m-team a[href="team.html#program"]').first().waitFor();
      assert.equal(await page.locator('#m-team ol.lessons a[href^="team-"]').count(),18);
      await page.locator('#m-team a[href="team.html#program"]').first().click();
      await page.locator('#lesson-2-2 summary').click({position:{x:12,y:12}});
      await page.locator('#lesson-2-2[open]').waitFor();
      await page.locator('#lesson-2-2 summary a').click();
      await page.waitForFunction(()=>window.PAGE?.id === 'team-2-2');
      assert.equal(await page.evaluate(()=>PAGE.id),'team-2-2');
      await page.goto(base+'practice.html#team-1-2');
      await page.locator('a[href="'+lessons[1]+'.html#team-practice"]').first().waitFor();
      await page.goto(base+'notebooks.html?lesson=team-1-2');
      assert.equal(await page.locator('#guideLesson').inputValue(), 'team-1-2');
      assert.ok(await page.locator('#guideNotebook').isVisible());
      assert.equal(await page.locator('#guideNotebook').getAttribute('href'),require('../engine/notebooks.json')['team-01'].url);
    }
    assert.deepEqual(errors,[]);
    console.log('Программа и переходы',width,'OK');
  } finally {await page.close()}
}

async function check(browser, file, lesson, width) {
  const context = await browser.newContext({
    viewport: {width, height: width > 1000 ? 960 : 800},
    reducedMotion: 'reduce', serviceWorkers: 'block'
  });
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
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => PAGE.id), 'team-' + lesson);
    const url = require('../engine/notebooks.json')['team-' + lesson.split('-')[0].padStart(2, '0')].url;
    for (const selector of ['.mi-notebook', '.nlm-open a']) {
      const link = page.locator(selector);
      assert.equal(await link.getAttribute('href'), url);
      assert.equal(await link.getAttribute('target'), '_blank');
    }
    assert.equal(await page.locator('#practice-lab[data-w=lab]').count(), 1);
    await checkScene(page, lesson==='1-3'?3:lesson);
    if(['3-1','3-2','3-3','6-2'].includes(lesson))await checkDesk(page,lesson);
    if(lesson.startsWith('1-'))for (const name of ['lab', 'test']) {
      await checkWidget(page.locator('[data-w="' + name + '"]'), Number(lesson.slice(-1)), name);
    }
    await checkDraft(page, lesson);
    await checkQuestions(page);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(file, width, 'OK');
  } catch (error) {
    throw new Error(file + ' · ' + width + ' px · ' + error.message + ' ' + errors.join(', '), {cause: error});
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const topics = require('../engine/course.json').blocks.find(b=>b.key==='team').topics;
    const all = topics.flatMap(t=>t.pages);
    assert.equal(all.length,18);
    const failed=[];
    for (const width of (process.env.TEAM_WIDTHS||'320,390,768,1366').split(',').map(Number)) {
      if (path.basename(root) === 'site') {
        try {await checkPreview(browser, width);} catch(e){console.error('preview',width,e.message);failed.push('preview-'+width);}
      }
      for (const p of all) {
        try {await check(browser, p.file, p.id.slice(5), width);}
        catch(e){console.error(e.message);failed.push(p.id+'-'+width);}
      }
    }
    assert.deepEqual(failed,[]);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
