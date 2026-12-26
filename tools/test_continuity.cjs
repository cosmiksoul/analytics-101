// После полной сборки: node tools/test_continuity.cjs. Для проверки публикации — A101_TEST_URL и --smoke.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const course = require('../engine/course.json');
const pages = course.blocks.flatMap(b => b.topics.flatMap(t => t.pages)).filter(p => p.file);
const file = id => pages.find(p => p.id === id).file + '.html';
const base = process.env.A101_TEST_URL || pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;
const smoke = process.argv.includes('--smoke');
const errors = [];

async function fresh(browser, width) {
  const page = await browser.newPage({viewport:{width,height:820}, reducedMotion:'reduce', locale:'ru-RU'});
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push([page.url(), e.message]));
  await page.route('**/*', r => r.request().url().startsWith(base) && r.request().method() === 'GET'
    ? r.continue() : r.abort());
  return page;
}
const el = (page, selector) => page.locator(selector);
const href = (page, selector) => el(page,selector).getAttribute('href');
const fit = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), page.url());
async function go(page, name) {
  const res = await page.goto(new URL(name,base).href, {timeout:45000});
  if (res) assert.ok(res.ok(), name + ' HTTP ' + res.status());
  await fit(page);
}
async function destinations(page, expected, back) {
  for (const [name,btn] of [['index.html','#resume'],['personal.html','#meResume'],['paths.html#product','#followPath']]) {
    await go(page,name);
    assert.equal(await href(page,btn),expected,btn);
    assert.equal(await el(page,'#previousLesson').isVisible(),!!back,name);
    if (back) assert.equal(await href(page,'#previousLesson'),back);
  }
}

async function lessonActions(browser, width) {
  const page = await fresh(browser, width);
  const old = file('da-11-5') + '#code';
  const join = file('da-3-2');
  await go(page,old);
  await page.waitForFunction(() => JSON.parse(localStorage['a101-last']||'{}').section==='code');
  await go(page,'curators.html');
  const example = await href(page,'#tip article:visible a');
  assert.equal(example,join+'?from=curators');
  await go(page,example+'#code');
  await el(page,'#code').waitFor();
  await go(page,'index.html');
  assert.equal(await href(page,'#resume'),old);
  await go(page,example);
  await el(page,'a.read-example').click();
  await page.waitForURL(new URL(join,base).href);
  await go(page,'index.html');
  assert.equal(await href(page,'#resume'),join);

  const id = 'da-11-5', lesson = file(id) + '?path=product';
  await go(page,lesson+'#materials');
  const material = '#mat a[href^="practice.html"]';
  const footer = '.page-end a[href^="practice.html"]';
  const atFinish = async () => {
    await page.waitForFunction(() => {
      const end = document.querySelector('#lesson-end:target');
      if (!end) return false;
      const rect = end.getBoundingClientRect();
      return rect.top >= document.querySelector('.top').getBoundingClientRect().bottom && rect.bottom <= innerHeight;
    });
    await fit(page);
  };
  assert.equal(await el(page,'section[data-sec="check"] + #lesson-end.page-end').count(),1);
  assert.equal(await el(page,'.page-end [data-done]').count(),1);
  assert.equal(await el(page,'.page-end ~ section #glossary').count(),1);
  assert.ok(await el(page,'.page-end ~ section #mat a[download]').count());
  assert.equal(await el(page,'.page-end ~ section #sources').count(),1);
  assert(await el(page,material).evaluate(link =>
    !!(link.compareDocumentPosition(document.getElementById('jn-task')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  await el(page,footer).scrollIntoViewIfNeeded();
  assert.equal(await href(page,footer),'practice.html?path=product&at=da-11-5.lesson-end#da-11-5');
  await el(page,footer).click();
  const task = '[data-task="da-11-5"][open]';
  await el(page,task+' [data-practice]').check();
  await el(page,task+' .task-bottom a').click();
  await page.waitForURL(new URL(lesson+'#lesson-end',base).href);
  await atFinish();
  assert(await el(page,'#jn-task').isChecked());
  assert.equal(await el(page,'.page-end [data-done]').getAttribute('aria-pressed'),'false');
  await el(page,'#mat a[href="#lesson-end"]').click();
  await atFinish();
  await el(page,'#jn-task').uncheck();
  assert(await el(page,'#mat a[href="#lesson-end"]').isHidden());
  await go(page,lesson+'#materials');
  await page.waitForFunction(() => document.querySelector('#mat a[href^="practice.html"]').href.includes('at=da-11-5.materials'));
  await el(page,material).click();
  await el(page,task).waitFor();
  assert(!await el(page,task+' [data-practice]').isChecked());
  assert.equal(await href(page,task+' .task-bottom a'),lesson+'#materials');
  await go(page,lesson+'#sources');
  await page.waitForFunction(() => document.querySelector('#prog a[href^="practice.html"]').href.includes('at=da-11-5.sources'));
  await el(page,'#article > .back-to-finish').click();
  await atFinish();
  await page.emulateMedia({media:'print'});
  assert(await el(page,'.page-end').isHidden());
  assert.equal(await el(page,'.back-to-finish:visible').count(),0);
  await page.close();
  console.log(width,'px · пример куратора, продолжение, задание в конце урока и отметка OK');
}

async function journey(browser, width) {
  await lessonActions(browser, width);
  const page = await fresh(browser,width);
  const a = file('da-11-5') + '?path=product', b = file('bi-3-1') + '?path=product';
  await go(page,a+'#code');
  await page.waitForFunction(() => JSON.parse(localStorage['a101-last']||'{}').section === 'code');
  await el(page,'#progBtn').click();
  const link = '#prog a[href^="practice.html"]';
  const address = await href(page,link);
  assert.equal(await href(page,'#mat a[href^="practice.html"]'),address);
  assert.match(address,/path=product.*#da-11-5$/);
  await el(page,link).click();
  const task = '[data-task="da-11-5"]';
  await el(page,task+'[open]').waitFor();
  await el(page,task+' [data-practice]').check();
  assert.equal(await href(page,task+' .task-bottom a'),a+'#code');
  assert.equal(await href(page,'[data-task="da-1-1"] .task-bottom a'),file('da-1-1'));
  await el(page,task+' .task-bottom a').click();
  await page.waitForURL(new URL(a+'#code',base).href);
  assert.equal(await href(page,'.page-end .next'),b);
  await destinations(page,a+'#code');
  await el(page,'#followPath').click();
  // Позиция чтения сохраняется в следующем кадре после прокрутки к кнопке.
  const finish = el(page,'.page-end [data-done]');
  assert.match(await finish.innerText(), /Завершить урок/);
  await finish.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const last = JSON.parse(localStorage['a101-last'] || '{}');
    return last.id === 'da-11-5' && last.section === 'check';
  });
  await finish.click();
  assert.match(await finish.innerText(), /Урок пройден/);
  await page.waitForFunction(() => JSON.parse(localStorage['a101-done']||'[]').includes('da-11-5'));
  await destinations(page,b,a+'#check');
  await go(page,'index.html');
  assert.match(await el(page,'#resume').innerText(),/Продуктовый аналитик · 1 из 37/);
  assert.match(await el(page,'#courseProgress').innerText(),new RegExp('Весь курс · 1 из '+pages.length));
  await go(page,'practice.html#da-11-5');
  assert.equal(await href(page,task+' .task-bottom a'),file('da-11-5'));
  await go(page,'practice.html?path=constructor&at=da-11-5.__proto__#da-11-5');
  assert.equal(await href(page,task+' .task-bottom a'),file('da-11-5'));
  await page.close();
  console.log(width,'px · DA 11.5 → практика → раздел кода → BI 3.1, три кнопки продолжения и возврат OK');
}

async function detour(browser, width) {
  const page = await fresh(browser,width);
  const a = file('da-11-5')+'?path=product', outside = file('ml-2-2')+'#code';
  const query = q => el(page,'#programQuery').fill(q);
  const product = '[data-lesson="da-11-5"]';
  const task = '#searchResults .practice-hit';
  const onCode = id => page.waitForFunction(id => {
    const last = JSON.parse(localStorage['a101-last']||'{}');
    return last.id === id && last.section === 'code';
  },id);
  await go(page,a+'#code');
  await onCode('da-11-5');
  await go(page,'index.html#program');
  assert.equal(await href(page,product),a);
  await query('Диаграмма Венна');
  const join = '[data-lesson="da-3-2"]';
  assert.equal(await href(page,join),file('da-3-2')+'?path=product#term-venn');
  await el(page,'#clearProgram').click();
  assert.equal(await href(page,join),file('da-3-2')+'?path=product');
  await query('DA 11.5');
  assert.equal(await href(page,task),'practice.html?path=product&at=da-11-5.code#da-11-5');
  await el(page,task).click();
  assert.equal(await href(page,'[data-task="da-11-5"] .task-bottom a'),a+'#code');
  await go(page,'index.html#program');
  await query('DA 11.5');
  assert.equal(await href(page,'#searchResults '+product),a);
  await el(page,product).click();
  assert.equal(await href(page,'.page-end .next'),file('bi-3-1')+'?path=product');
  await el(page,'#code').evaluate(e=>e.scrollIntoView());
  await onCode('da-11-5');
  await go(page,'index.html#program');
  await query('ML 2.2');
  assert.equal(await href(page,'#searchResults [data-lesson]'),file('ml-2-2'));
  assert.equal(await href(page,task),'practice.html#ml-2-2');
  await el(page,'#searchResults [data-lesson]').click();
  await page.evaluate(()=>location.hash='code');
  await onCode('ml-2-2');
  await destinations(page,a+'#code',outside);
  await fit(page);

  await go(page,'index.html#progress');
  const download = page.waitForEvent('download');
  await el(page,'#downloadProgress').click();
  const data = JSON.parse(require('node:fs').readFileSync(await (await download).path(),'utf8'));
  assert.deepEqual(data.study.positions.product,{id:'da-11-5',section:'code'});
  const restore = async file => {
    await page.evaluate(()=>localStorage.clear());
    await go(page,'index.html#progress');
    await el(page,'#importProgress').setInputFiles({name:'course.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify(file))});
  };
  await restore({...data,study:{...data.study,positions:{product:{id:'ml-2-2'}}}});
  await el(page,'#importMessage.error').waitFor();
  await restore(data);
  await el(page,'#mergeProgress').click();
  await destinations(page,a+'#code',outside);
  delete data.study.positions;
  await restore({...data,last:{id:'da-11-5',section:'code',path:'product'}});
  await el(page,'#mergeProgress').click();
  await go(page,outside);
  await onCode('ml-2-2');
  await destinations(page,a+'#code',outside);
  await page.evaluate(()=>localStorage.setItem('a101-done','["da-11-5"]'));
  await destinations(page,file('bi-3-1')+'?path=product',outside);
  await go(page,a+'#code');
  await onCode('da-11-5');
  await go(page,'paths.html#product');
  await el(page,'#leavePath').click();
  await go(page,'index.html');
  assert.equal(await href(page,product),file('da-11-5'));
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage['a101-done'])),['da-11-5']);
  assert.ok(!(await href(page,'#resume')).includes('path='));
  await go(page,'paths.html#product');
  assert.equal(await href(page,'#followPath'),file('bi-3-1')+'?path=product');
  await page.close();
  console.log(width,'px · поиск, чтение вне маршрута, перенос и выход OK');
}

async function coverage(browser) {
  const page = await fresh(browser,1100);
  await go(page,'paths.html#product');
  const data = await page.evaluate(() => {
    const {lessons, routes, continuation} = window.A101;
    const paths = {};
    let links = 0;
    for (const [key,path] of Object.entries(routes)) {
      const ids = paths[key] = path.stages.flatMap(s=>s.ids);
      for (const [i,id] of ids.entries()) {
        const section = lessons[id].sections.at(-1);
        localStorage.setItem('a101-last',JSON.stringify({id,section,path:key}));
        const unfinished = continuation(lessons,new Set(),key);
        if (unfinished.url !== lessons[id].file+'.html?path='+key+'#'+section) throw Error(key+' section '+id);
        if (i===ids.length-1) continue;
        const expected = lessons[ids[i+1]].file+'.html?path='+key;
        if (continuation(lessons,new Set([id]),key).url !== expected) throw Error(key+' next '+id);
        links++;
      }
      if (continuation(lessons,new Set(ids),key).url!=='practice.html?path='+key) throw Error(key+' end');
      const outside = Object.keys(lessons).find(id=>!ids.includes(id));
      const saved = ids[Math.floor(ids.length/2)], section = lessons[saved].sections.at(-1);
      localStorage.setItem('a101-path-positions',JSON.stringify({[key]:{id:saved,section}}));
      localStorage.setItem('a101-last',JSON.stringify({id:outside}));
      const resume = continuation(lessons,new Set(),key);
      if (resume.url !== lessons[saved].file+'.html?path='+key+'#'+section ||
          resume.back !== lessons[outside].file+'.html') throw Error(key+' detour');
      localStorage.removeItem('a101-path-positions');
    }
    return {paths,links};
  });
  const last = pages.at(-1).id;
  for (const [key,members] of Object.entries(data.paths)) {
    await go(page,'practice.html?path='+key+'#'+last);
    const links = await el(page,'.task').evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>
      [el.dataset.task,el.querySelector('.task-bottom a').getAttribute('href')])));
    assert.equal(Object.keys(links).length,pages.length);
    for(const p of pages) assert.equal(links[p.id],p.file+'.html'+(members.includes(p.id)?'?path='+key:''),key+' '+p.id);
  }
  await go(page,'practice.html?path=product&at=da-11-5.code#da-11-5');
  await el(page,'#taskModule').selectOption('da');
  await page.evaluate(() => { location.hash = 'da-3-2'; });
  await el(page,'[data-task="da-3-2"][open]').waitFor();
  assert.equal(await el(page,'#taskModule').inputValue(),'da');
  assert.equal(await href(page,'[data-task="da-3-2"] .task-bottom a'),file('da-3-2')+'?path=product');
  await page.evaluate(() => { location.hash = 'da-11-5'; });
  await el(page,'[data-task="da-11-5"][open]').waitFor();
  assert.equal(await href(page,'[data-task="da-11-5"] .task-bottom a'),file('da-11-5')+'?path=product#code');
  await page.evaluate(() => {
    localStorage.setItem('a101-path',JSON.stringify('product'));
    localStorage.setItem('a101-last',JSON.stringify({id:'da-3-1',section:'code',path:'product'}));
    localStorage.setItem('a101-path-starts',JSON.stringify({product:1}));
  });
  await go(page,'index.html');
  assert.equal(await href(page,'#resume'),file('da-9-1')+'?path=product');
  assert.equal(await href(page,'#previousLesson'),file('da-3-1')+'#code');
  assert.equal(await href(page,'[data-lesson="da-3-1"]'),file('da-3-1'));
  assert.equal(await href(page,'[data-lesson="da-9-1"]'),file('da-9-1')+'?path=product');
  const missed = await page.evaluate(() => {
    const input = document.getElementById('programQuery');
    const titles = Array.from(document.querySelectorAll('a[data-lesson]'), a =>
      [a.dataset.lesson, a.querySelector('.lesson-name').firstChild.textContent]);
    return titles.filter(([id,title]) => {
      input.value = title;
      input.dispatchEvent(new Event('input'));
      return document.querySelector('#searchResults [data-lesson]')?.dataset.lesson !== id;
    });
  });
  assert.deepEqual(missed,[]);
  console.log('Поиск по полным названиям уроков OK');
  await page.close();
  console.log('Маршрутов',Object.keys(data.paths).length,'· переходов',data.links,'· заданий на каждом маршруте',pages.length,'OK');
}

async function search(browser,width) {
  const page = await fresh(browser,width);
  await go(page,'index.html#program');
  const find = q => el(page,'#programQuery').fill(q);
  const results = '#searchResults li > a:first-child';
  const lesson = async (q,id) => {
    await find(q);
    assert.equal(await el(page,results).first().getAttribute('data-lesson'),id,q);
    await fit(page);
  };
  assert.equal(await page.evaluate(() => Object.values(window.A101.search.tasks).filter(Boolean).length),pages.length);
  for (const q of ['JOIN','джойн','объединить таблицы','иннер джойн','ощшт']) await lesson(q,'da-3-2');
  await find('объединить таблицы');
  assert.equal(await el(page,results).nth(1).getAttribute('data-lesson'),'da-2-4');
  await el(page,'#programQuery').press('ArrowDown');
  assert.equal(await el(page,':focus').getAttribute('data-lesson'),'da-3-2');
  for (const q of ['A/B','А/Б-тест','AB тест']) {
    await lesson(q,'da-11-1');
    assert.equal(await el(page,'#searchResults [data-lesson="da-1-1"]').count(),0);
  }
  for(const [q,id] of [['SQL','da-3-1'],['gistogramma','da-7-2'],['как объединить две таблицы в pandas','da-2-4'],['пандас','da-2-1'],['убрать дубли','da-2-3'],['group by','da-3-3'],
    ['groupby','da-2-4'],['ROC AUC','ml-4-3'],['ML 2.2','ml-2-2']]) await lesson(q,id);
  assert.equal(await el(page,results).count(),1);
  for(const [q,key] of [['конверсия упала','funnel'],['не совпадает выручка','payments'],
    ['велопрокат','bikes'],['вторая смена','support'],['конфиденциальность','club']]) {
    await find(q);
    assert.equal(await el(page,results).first().getAttribute('href'),'cases.html?case='+key);
    assert.ok(await el(page,'#searchResults .lesson-hit').count() > 0);
    await fit(page);
  }
  await lesson('продали одиннадцать','bi-3-2');
  assert.equal(await href(page,'#searchResults .practice-hit'),'practice.html#bi-3-2');
  await el(page,'#searchResults .practice-hit').click();
  await el(page,'[data-task="bi-3-2"][open]').waitFor();
  await page.goBack();
  await el(page,'#clearProgram').click();
  assert.equal(await el(page,'.unit [data-lesson]').count(),pages.length);
  await el(page,'[data-route-toggle]').check();
  await find('ML 9.1');
  assert.equal(await el(page,results).count(),0);
  await el(page,'[data-route-toggle]').uncheck();
  assert.equal(await el(page,results).count(),1);
  await page.close();
  console.log(width,'px · поиск по номерам, терминам, синонимам, заданиям и кейсам OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (!smoke) await coverage(browser);
    for (const width of smoke ? [390] : [320,1366]) {
      await journey(browser,width);
      if (!smoke) await detour(browser,width);
      await search(browser,width);
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
