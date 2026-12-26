// Полная сборка, затем node tools/test_learning.cjs. Только чистые профили браузера.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const root = path.join(__dirname, '../site');
const base = process.env.A101_TEST_URL || pathToFileURL(root + path.sep).href;
const course = require('../engine/course.json');
const byId = Object.fromEntries(course.blocks.flatMap(b => b.topics.flatMap(t => t.pages))
  .filter(p=>p.file).map(p=>[p.id,p]));
const html = name => fs.readFileSync(path.join(root, name+'.html'), 'utf8');
const data = source => JSON.parse(source.match(/<script>window\.A101 = (.+?);<\/script>/s)[1]);
const { routes } = data(html('paths'));
const { quizzes } = data(html('review'));
const prerequisites = require('../engine/lesson-links.json');
const { tasks } = data(html('practice'));
const personal = data(html('personal')).lessons;
const errors = [];

function coverage() {
  const starts = {}, all = Object.keys(byId);
  assert.deepEqual(Object.keys(tasks).sort(),[...all].sort());
  let count = 0, links = 0;
  assert.equal(Object.keys(routes).length, 7);
  for (const [k,r] of Object.entries(routes)) {
    const ids = r.stages.flatMap(s=>s.ids);
    assert.ok(new Set(ids).size === ids.length && ids.length > 0);
    ids.forEach((id,i)=>{
      assert.ok(byId[id] && !byId[id].optional);
      // Внешние ссылки остаются подсказками. Внутри маршрута основа должна идти первой.
      for (const prior of prerequisites[id].before) {
        assert.ok(ids.indexOf(prior) < i, `${k}: ${id} требует ещё не пройденный ${prior}`);
      }
      (starts[id] ??= {})[k] = [byId[ids[i-1]]?.file,byId[ids[i+1]]?.file];
    });
  }
  for(const id of all){
    const source = html(byId[id].file);
    for (const field of ['action','result','start','check'])
      assert.ok(tasks[id][field]?.trim(),id + ' · ' + field);
    assert.equal(tasks[id].requirements,tasks[id].files.includes('requirements.txt'),id);
    if(tasks[id].browser) assert.match(source,/id="practice-lab" data-w="(?:lab|nested)"/,id);
    assert.ok(tasks[id].body && tasks[id].tools.length,id);
    for(const [,file] of tasks[id].downloads) {
      assert.ok(fs.statSync(path.join(root,file)).size > 0,file);
      links++;
    }
    const model = data(source);
    assert.deepEqual(Object.keys(model.studyPaths).sort(),Object.keys(starts[id]||{}).sort());
    for(const [k,row] of Object.entries(model.studyPaths)){
      assert.deepEqual([row.prev?.file,row.next?.file],starts[id][k],id+' '+k);
    }
    for(const [key,q] of Object.entries(quizzes[id])){
      assert.ok(q.options[q.correct] && q.why && q.text && q.section[1]);
      assert.equal(q.correctId, personal[id].questions[key][0], id+' '+key+' · кабинет и повторение');
      assert.equal(new Set(q.options).size, q.options.length, id+' '+key+' · повтор варианта');
      assert.ok(source.includes('data-q="'+key+'"') && source.includes('id="'+q.section[0]+'"'), id + ' ' + key);
      count++;
    }
  }
  console.log(all.length,'заданий,',links,'архивов,',count,'вопросов, все связи маршрутов проверены');
}

// Ищем подсказки для угадывания, не фиксируя буквы отдельных ответов.
function checkBank(prefix) {
  const groups = new Map();
  for (const [id,questions] of Object.entries(quizzes)) {
    if (!id.startsWith(prefix)) continue;
    const keys = new Set();
    for (const {options,correct} of Object.values(questions)) {
      const n = options.length;
      if (!groups.has(n)) groups.set(n,{counts:Array(n).fill(0), longest:0, shortest:0});
      const group = groups.get(n);
      keys.add(correct);
      group.counts[correct]++;
      if (options.every((o,i) => i===correct || o.trim().length < options[correct].trim().length)) group.longest++;
      if (options.every((o,i) => i===correct || o.trim().length > options[correct].trim().length)) group.shortest++;
    }
    assert.ok(keys.size>1, id+' · все ответы на одной позиции');
  }
  assert.ok(groups.size, 'Нет вопросов для проверки: '+prefix);
  for (const [n,{counts,longest,shortest}] of groups) {
    const total = counts.reduce((x,y)=>x+y,0);
    // Допускаем изменение отдельных вопросов, ловим заметный перекос в банке.
    const limit = total/n + Math.sqrt(total);
    assert.ok(Math.max(...counts) <= limit, prefix+' · позиции: '+counts);
    assert.ok(longest <= limit, prefix+' · слишком часто верен самый длинный вариант: '+longest+'/'+total);
    assert.ok(shortest <= limit, prefix+' · слишком часто верен самый короткий вариант: '+shortest+'/'+total);
  }
}

async function browserTest(browser,width){
  const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  await page.route('https://**',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  page.on('pageerror',e=>{errors.push(String(e));console.error(e.message);});
  const el=s=>page.locator(s);
  const go=file=>page.goto(new URL(file,base).href);
  const read=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),page.url());
  await go('index.html');
  assert.equal(await el('.home-tools a[href="review.html"]').count(),1);
  assert.equal(await el('.home-tools a[href="paths.html"],.home-tools a[href="practice.html"]').count(),0);
  assert.equal(await el('#about a[href="paths.html"],#about a[href="practice.html"]').count(),2);
  await fit();
  // До редакции в DA 3.1 верные варианты всех семи вопросов имели индекс 1.
  const key = 'da-3-1-answers', sql = quizzes['da-3-1'];
  await page.evaluate(k=>localStorage.setItem(k, JSON.stringify({q2:1, q3:0})),key);
  await go(byId['da-3-1'].file+'.html');
  const box = k => el(`.check[data-q="${k}"]`);
  assert.equal(await box('q2').locator('.choice.right').count(),1);
  assert.equal(await box('q3').locator('.choice.wrong').count(),1);
  await box('q4').locator('.choice').nth(sql.q4.correct).click();
  assert.deepEqual(await read(key),{q2:1,q3:0,q4:1},'Ответы хранят исходные номера');
  await page.reload();
  assert.equal(await el('.choice.right').count(),2);
  await go('review.html');
  assert.equal(await el('.mistake').count(),1);
  await el('[data-retry="0"]').click();
  await el(`[data-choice="${sql.q3.correct}"]`).click();
  assert.equal(await el('.study-option.correct').count(),1);
  assert.equal(await el('.study-option.incorrect').count(),0);
  await page.evaluate(k=>{localStorage.removeItem(k);localStorage.removeItem('a101-repeats');},key);
  await go('index.html');
  await el('.home-tools a[href="review.html"]').click();
  await el('#tryLesson').waitFor();
  await fit();
  const id='bi-1-1', bid=byId[id], q=quizzes[id].q1, wrong=(q.correct+1)%q.options.length;
  await go(bid.file+'.html');
  await el('.check[data-q="q1"] [data-i="'+wrong+'"]').click();
  await el('#myMistakes').click();
  await el('.mistake').first().waitFor();
  assert.equal(await el('.mistake').count(),1);
  await fit();
  const today=()=>page.evaluate(()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;});
  async function repeat(i){
    await el('[data-retry="0"]').click();
    assert.equal(await el('.study-option:disabled,.study-option.correct,.study-option.incorrect').count(),0);
    await fit();
    await el('[data-choice="'+i+'"]').click();
    assert.equal(await el('.review-answer a').getAttribute('href'),bid.file+'.html?from=review#'+q.section[0]);
    await el('#reviewFeedback button').click();
    await el('#reviewBody button').click();
    return (await read('a101-repeats'))[id+':q1'];
  }
  let first = await repeat(q.correct);
  assert.deepEqual(first, {step:1,due:(await today())+1});
  assert.deepEqual(await repeat(q.correct),first,'ранняя попытка не должна сокращать интервал');
  assert.deepEqual(await read(id+'-answers'),{q1:wrong});
  assert.equal((await repeat(wrong)).step,0);
  for(const [i,delay] of [1,3,7,30,0].entries()){
    const mark=await repeat(q.correct);
    assert.deepEqual(mark,{step:i+1,due:(await today())+delay});
    if(delay){
      await page.evaluate(id=>{
        const state=JSON.parse(localStorage.getItem('a101-repeats'));
        state[id+':q1'].due-=31;
        localStorage.setItem('a101-repeats',JSON.stringify(state));
      },id);
      await page.reload();
    }
  }
  await el('#dueFilter').selectOption('done');
  assert.equal(await el('.mistake').count(),1);
  await page.evaluate(()=>{
    for(const [id,bank] of Object.entries(A101.quizzes).slice(0,3)){
      const row={};
      for(const [q,item] of Object.entries(bank)) row[q]=(item.correctId+1)%item.options.length;
      localStorage.setItem(id+'-answers',JSON.stringify(row));
    }
  });
  await page.reload();
  await el('#reviewModule').selectOption('da');
  await el('#trainingSize').selectOption('10');
  await el('#startReview').click();
  assert.match(await el('#sessionProgress').innerText(),/из 10/);
  await el('#stopReview').click();
  await el('#reviewModule').selectOption('bi');
  assert.equal(await el('.mistake').count(),1);

  await go('paths.html#product');
  const r=routes.product;
  await fit();
  if (width < 700) await el('#pathSelect').selectOption('bi');
  else await el('#pathMenu a[href="#bi"]').click();
  await page.waitForFunction(()=>document.getElementById('pathTitle').textContent==='BI-аналитик');
  await go('paths.html#product');
  await page.waitForFunction(()=>document.getElementById('pathTitle').textContent==='Продуктовый аналитик');
  await el('#diagnose').click();
  for (const [i,stage] of r.stages.entries()) {
    await el('[data-choice="'+(i===1 ? -1 : stage.correct)+'"]').click();
  }
  await fit();
  assert.match(await el('#applyStart').innerText(),/2/);
  await el('#applyStart').click();
  assert.equal(await read(course.storageKey),null);
  const firstProduct=byId[r.stages[1].ids[0]];
  assert.equal(await el('#followPath').getAttribute('href'), firstProduct.file+'.html?path=product');
  await el('#followPath').click();
  await el('.lesson-path').waitFor();
  assert.equal(await el('.page-end .prev').getAttribute('href'),'paths.html#product');
  await el('.page-end [data-done]').click();
  await go('index.html');
  assert.ok((await el('#resume').getAttribute('href')).includes('?path=product'));
  await go('paths.html#product');
  assert.match(await el('#pathProgress').innerText(),/Пройдено 1 из/);
  await el('#resetStart').click();
  const end=byId[r.stages[0].ids.at(-1)];
  await go(end.file+'.html?path=product');
  await el('.page-end .next').click();
  await page.waitForURL(new URL(firstProduct.file+'.html?path=product',base).href);
  await fit();

  await el('#mat a[href^="practice.html"]').first().click();
  await el('.task[open]').waitFor();
  assert.equal(await el('.task[open]').getAttribute('data-task'),firstProduct.id);
  await fit();
  for (const id of ['da-3-1','da-9-4','de-1-2','ml-3-1','bi-1-2','ai-2-2']) {
    await go('practice.html#' + id);
    const card = el('[data-task="'+id+'"][open]');
    await card.waitFor();
    assert.equal(await card.locator('.task-result').innerText(),tasks[id].result);
    assert.ok(await card.locator('.task-start').isVisible());
    assert.ok(await card.locator('.task-check').isVisible());
    assert.equal(await card.locator('.solution[open]').count(),0);
    if(id==='da-3-1') {
      assert.match(await card.innerText(),/data\/shop\/shop.sqlite/);
      assert.match(await card.locator('[download]').last().innerText(),/Нужно для задания/);
      assert.doesNotMatch(await card.innerText(),/1191/);
      await card.locator('.solution summary').click();
      assert.match(await card.innerText(),/1191/);
    }
    if(id==='da-9-4') assert.match(await card.locator('[download]').last().innerText(),/Дополнительно/);
    if(id==='de-1-2') {
      assert.doesNotMatch(await card.innerText(),/Нет заказов|6 500|9 360|Проверьте заказ 1068/);
      assert.equal(await card.locator('.solution').count(),3);
      await card.locator('.solution summary').first().click();
      assert.match(await card.innerText(),/Нет заказов/);
      assert.doesNotMatch(await card.innerText(),/9 360/);
    }
    if(id==='ml-3-1') assert.match(await card.locator('.task-setup').textContent(),/pip install -r requirements.txt/);
    if(id==='bi-1-2') assert.match(await card.locator('.study-actions a').first().getAttribute('href'),/#practice-lab$/);
    await fit();
  }
  await go('practice.html');
  if (await el('#practiceFilters').isHidden()) await el('#toggleFilters').click();
  await el('#taskModule').selectOption('da');
  await el('#taskTopic').selectOption('da-03');
  await el('#taskTool').selectOption('SQL');
  await el('#taskTime').selectOption('30');
  await el('#taskLevel').selectOption('2');
  await el('#taskQuery').fill('exercises.sql');
  assert.equal(await el('.task').count(),1);
  await el('.task summary').click();
  await fit();
  assert.equal(await el('.task[open] [download]').count(),2);
  await el('input[data-practice="da-3-2"]').check();
  assert.deepEqual(await read('a101-practice'),['da-3-2']);
  assert.deepEqual(await read(course.storageKey),[firstProduct.id]);
  await page.reload();
  assert.ok(await el('[data-practice="da-3-2"]').isChecked());
  assert.equal(await el('.task').count(),1);
  assert.equal(await el('#taskTopic').inputValue(), 'da-03');
  assert.equal(await el('#toggleFilters').getAttribute('aria-expanded'), 'false');
  await el('#taskQuery').fill('неттакогозадания');
  assert.ok(await el('.study-empty').isVisible());
  await el('#resetTasks').click();
  await el('#toggleFilters').click();
  assert.equal(await el('#toggleFilters').getAttribute('aria-expanded'), 'true');
  await el('#taskStatus').selectOption('done');
  assert.equal(await el('.task').count(),1);
  await fit();

  await go('index.html#progress');
  const waitDownload=page.waitForEvent('download');
  await el('#downloadProgress').click();
  const exported=JSON.parse(fs.readFileSync(await (await waitDownload).path(),'utf8'));
  assert.equal(exported.study.repeats[id+':q1'].step,5);
  assert.deepEqual(exported.study.practice,['da-3-2']);
  await page.evaluate(()=>localStorage.clear());
  const importFile=async obj=>el('#importProgress').setInputFiles({
    name:'course.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))
  });
  await importFile({...exported,study:{...exported.study,starts:{abc:123}}});
  await el('#importMessage.error').waitFor();
  assert.equal(await read('a101-practice'),null);
  await importFile(exported);
  await el('#mergeProgress').click();
  assert.deepEqual(await read('a101-repeats'),exported.study.repeats);
  assert.deepEqual(await read('a101-practice'),exported.study.practice);
  assert.deepEqual(await read('a101-path-starts'),exported.study.starts);
  const legacy={...exported};delete legacy.study;
  await importFile(legacy);
  await el('#mergeProgress').click();
  assert.deepEqual(await read('a101-practice'),exported.study.practice);
  await page.close();
  console.log(width,'px — повторение, диагностика, переходы, задания и перенос прогресса OK');
}
(async()=>{
  coverage();
  for (const block of course.blocks.filter(b=>b.ready)) checkBank(block.key+'-');
  const browser=await chromium.launch();
  try{
    for(const w of [320,1366]) await browserTest(browser,w);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
