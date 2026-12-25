// После сборки site/. Сопоставляем выдачу с текущими уроками, а не с фиксированной длиной каталога.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const base = process.env.A101_TEST_URL || pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;
const lessons = require('../engine/course.json').blocks.flatMap(b => b.topics.flatMap(t =>
  t.pages.filter(p => p.file).map(p => [b.key.toUpperCase()+' '+p.num,p.id])));
const queries = ['JOIN','джойн','объединить таблицы','А/Б-тест','AB тест','убрать дубли','ML 2.2',
  'SQL 3.2','пандас','конверсия упала','гистограмма','доверительный интервал','корреляция',
  'утечка данных','ROC AUC','NULL','не совпадает выручка','SQL','group by','groupby',
  'фильтр','дубли','дубликаты','среднее'];
const errors = [];

async function run(browser,width) {
  const page = await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*',r => r.request().url().startsWith(base) && r.request().method()==='GET'
    ? r.continue() : r.abort());
  const go = name => page.goto(new URL(name,base).href);
  const el = selector => page.locator(selector);
  const find = text => el('#taskQuery').fill(text);
  const tasks = () => el('.task').evaluateAll(nodes=>nodes.map(n=>n.dataset.task));
  const fit = () => page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1);
  await go('practice.html');
  if (width > 980) {
    const bad = await page.evaluate(lessons => {
      const field = document.getElementById('taskQuery');
      return lessons.filter(([query,id])=>{
        field.value=query;
        field.dispatchEvent(new Event('input'));
        const hits = document.querySelectorAll('.task');
        return hits.length !== 1 || hits[0].dataset.task !== id;
      });
    },lessons);
    assert.deepEqual(bad,[]);
    console.log(lessons.length,'кодов · ровно одно задание на урок OK');
    await go('practice.html');
  }
  for (const q of queries) {
    await find(q);
    assert.ok((await tasks()).length,q);
    assert.ok(await fit(),width+' '+q);
  }
  for (const [q,id] of [['джойн','da-3-2'],['ощшт','da-3-2'],['убрать дубли','da-2-3'],['А/Б-тест','da-11-1'],
    ['пандас','da-2-1'],['ROC AUC','ml-4-3'],['SQL 3.2','da-3-2'],['гистограмма','da-7-2']]) {
    await find(q);
    assert.equal((await tasks())[0],id,q);
  }
  await find('объединить таблицы');
  assert.deepEqual((await tasks()).slice(0,2),['da-3-2','da-2-4']);
  for (const [q,key] of [['конверсия упала','funnel'],['не совпадает выручка','payments']]) {
    await find(q);
    assert.ok(await el('#taskList a[href="cases.html?case='+key+'"]').isVisible());
    const steps = await page.evaluate(key=>window.A101.search.cases.find(c=>c.key===key).steps.map(([id])=>id),key);
    assert.deepEqual((await tasks()).slice(0,steps.length),steps,q);
  }
  await find('неттакогозадания');
  assert.ok(await el('.study-empty').isVisible());
  assert.equal(await el('#dropTaskFilters').count(),0);
  await find('ML 2.2');
  if (width < 620) await el('#toggleFilters').click();
  await el('#taskModule').selectOption('bi');
  assert.deepEqual(await tasks(),[]);
  await el('#dropTaskFilters').click();
  assert.equal(await el('#taskQuery').inputValue(),'ML 2.2');
  assert.deepEqual(await tasks(),['ml-2-2']);
  await el('.task summary').click();
  await page.reload();
  await el('.task[open][data-task="ml-2-2"]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('q'),'ML 2.2');
  assert.equal(new URL(page.url()).hash,'#ml-2-2');
  assert.equal(new URL(page.url()).searchParams.has('module'),false);
  await find('exercises.sql');
  assert.ok((await tasks()).includes('da-3-2'));
  await el('#resetTasks').click();
  assert.equal((await tasks()).length,20);
  await el('#moreTasks').click();
  assert.equal((await tasks()).length,40);
  await go('practice.html#'+lessons.at(-1)[1]);
  await el('.task[open]').waitFor();
  assert.equal(await el('.task[open]').getAttribute('data-task'),lessons.at(-1)[1]);
  assert.ok(await fit());
  await page.close();
  console.log(width,'px ·',queries.length,'запроса, файлы, фильтры, ссылки и пагинация OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for(const width of [320,1366]) await run(browser,width);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
