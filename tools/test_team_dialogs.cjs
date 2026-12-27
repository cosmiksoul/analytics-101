// После сборки выполните node tools/test_team_dialogs.cjs [site|dist/standalone].
// Для проверки виджетов без сборки доступен режим --source.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const course = path.resolve(__dirname, '..');
const source = process.argv[2] === '--source';
const root = path.resolve(course, source ? 'site' : process.argv[2] || 'site');
const base = pathToFileURL(root + path.sep).href;
const lessons = ['2-1','2-2','2-3','5-1','5-2','5-3','6-1','6-3'];

const status = box => box.locator('[role=status]');
const feedback = async (box, re) => assert.match(await status(box).innerText(), re);
const click = async (box, id) => {
  const button = box.locator('[data-choice="' + id + '"]');
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
};
const snapshot = box => box.evaluate(el => ({
  text: el.innerText,
  values: [...el.querySelectorAll('input,select')].map(n => n.value),
  pressed: [...el.querySelectorAll('[data-choice][aria-pressed=true]')].map(n => n.dataset.choice)
}));
async function reset(box, initial) {
  await box.locator('[data-reset]').click();
  assert.deepEqual(await snapshot(box), initial, 'Сброс виджета');
}
async function compose(box, right, success, hints) {
  const check = () => box.locator('[data-check]').click();
  const fields = box.locator('select[data-field]');
  assert.equal(await fields.count(), right.length);
  await check();
  await feedback(box, hints[0]);
  for (let i=0; i<right.length; i++) await fields.nth(i).selectOption(String(right[i]));
  await fields.nth(1).selectOption(String((right[1]+1)%3));
  await check();
  await feedback(box, hints[1]);
  await fields.nth(1).selectOption(String(right[1]));
  await check();
  await feedback(box, success);
}
async function checkLesson(page, lesson) {
  const lab = page.locator('[data-w=lab]'), test = page.locator('[data-w=test]');
  await lab.waitFor();
  await test.waitFor();
  const initialLab = await snapshot(lab), initialTest = await snapshot(test);
  switch (lesson) {
    case '2-1':
      // Три вопроса ограничены по числу, лишний вопрос оставляет пробелы.
      for (const id of ['0','1','2']) await click(lab,id);
      await feedback(lab,/Осталось уточнить: цена ошибки/);
      await lab.locator('[data-choice="3"]').click();
      assert.equal(await lab.locator('[data-choice][aria-pressed=true]').count(),3);
      await lab.locator('[data-choice="2"]').click();
      await click(lab,'3');
      await feedback(lab,/Осталось уточнить: срок/);
      await click(test,'rank'); await feedback(test,/Проверьте выбор/);
      await click(test,'time'); await feedback(test,/Верно.*длительности визитов/s);
      await click(test,'terminal');
      await click(test,'time'); await feedback(test,/Проверьте выбор.*очередью до талона/s);
      await click(test,'line'); await feedback(test,/Верно.*очередью до талона/s);
      break;
    case '2-2': {
      const range = lab.locator('input[type=range]');
      for (const [value, text] of [['9',/9 минут.*7 мин/s],['18',/9 минут.*16 мин/s]]) {
        await range.fill(value);
        await feedback(lab,text);
        assert.equal(await range.getAttribute('aria-valuetext'),'18:'+value.padStart(2,'0'));
      }
      await click(test,'wait'); await feedback(test,/Проверьте границы/);
      await click(test,'ticket'); await feedback(test,/Верно.*Обе границы/s);
      await click(test,'work'); await feedback(test,/Проверьте границы.*начала обслуживания/s);
      break;
    }
    case '2-3':
      await click(lab,'0-1'); await feedback(lab,/Нужно исправить: Результат/);
      for (const id of ['0-0','1-1','2-0','3-1','4-1']) await click(lab,id);
      await feedback(lab,/Карточка согласована/);
      await click(test,'early'); await feedback(test,/Проверьте правило/);
      await click(test,'late'); await feedback(test,/Верно.*12 минут/s);
      await click(test,'open');
      await click(test,'late'); await feedback(test,/Проверьте правило.*без закрытия/s);
      await click(test,'none'); await feedback(test,/Верно.*отдельно/s);
      break;
    case '5-1':
      await click(lab,'style'); await feedback(lab,/Предложение по оформлению/);
      await click(lab,'label'); await feedback(lab,/Обязательная правка/);
      await click(lab,'rows'); await feedback(lab,/24 минуты/);
      await compose(test,[1,0,2,0],/Замечание содержит место/,[/Место.*Найдите/s,/Пример.*Назовите/s]);
      break;
    case '5-2':
      await click(lab,'absent'); await feedback(lab,/0 событий/);
      await click(lab,'retry'); await feedback(lab,/1 событие из 2 доставок/);
      await click(lab,'normal'); await feedback(lab,/1 событие/);
      await compose(test,[1,0,2,1],/Спецификация готова/,[/Условие.*фактическое начало/s,/Поля.*ключ события/s]);
      break;
    case '5-3':
      await compose(lab,[1,0,2,1],/План сохраняет встречу/,[/К встрече.*Речной/s,/Зависимость.*Полнота/s]);
      await click(test,'vague'); await feedback(test,/Риск неясен/);
      await click(test,'silent'); await feedback(test,/Нет согласования/);
      await click(test,'clear'); await feedback(test,/Есть выбор/);
      break;
    case '6-1':
      await compose(lab,[1,0,0,0],/Ответ готов/,[/Действие/,/Сравнение/]);
      await compose(test,[1,2,0],/Ответ готов/,[/Ответ руководителю/,/Что наблюдать/]);
      break;
    case '6-3':
      for (const [id,re] of [
        ['0',/Нет исходных визитов/],['1',/Нет правила отбора/],
        ['2',/Нельзя подтвердить/],['3',/не знает, какие числа/],
        ['4',/неизвестно, что согласовал руководитель/]
      ]) {
        await click(lab,id); await feedback(lab,re);
        await lab.locator('[data-choice="' + id + '"]').click();
        await feedback(lab,/Все пять записей на месте/);
      }
      await click(test,'other'); await feedback(test,/Различаются день недели и час/);
      await click(test,'certain'); await feedback(test,/не показывают эффект/);
      await click(test,'same'); await click(test,'mix');
      await feedback(test,/совпадают день, час и нагрузка.*не доказывает причину/s);
      await click(test,'load'); await feedback(test,/разной нагрузке/i);
      break;
    default: throw Error('Неизвестный урок: '+lesson);
  }
  await reset(lab, initialLab);
  await reset(test, initialTest);
}
async function run(browser, width) {
  const page = await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  if (!source) await page.route('**/*', route =>
    route.request().url().startsWith(base) ? route.continue() : route.abort());
  try {
    for (const lesson of lessons) {
      try {
        if (source) {
          await page.setContent('<div data-w="lab"></div><div data-w="test"></div>');
          await page.addScriptTag({path:path.join(course,'pages','team-'+lesson,'page.js')});
          await page.evaluate(()=>{
            for (const name of ['lab','test']) window.PAGE.widgets[name](document.querySelector('[data-w='+name+']'));
          });
        } else {
          const slug=require('../pages/team-'+lesson+'/meta.json').file;
          await page.goto(base+slug+'.html');
        }
        await checkLesson(page,lesson);
        assert.deepEqual(errors,[]);
      } catch (e) {
        throw new Error('Урок '+lesson+', ширина '+width+': '+e.message,{cause:e});
      }
    }
  } finally { await page.close(); }
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try { for (const width of [390,1366]) await run(browser,width); }
  finally { await browser.close(); }
  console.log('Виджеты 2.1–2.3, 5.1–5.3, 6.1 и 6.3 проверены на 390 и 1366 px.');
})().catch(e=>{console.error(e);process.exitCode=1;});
