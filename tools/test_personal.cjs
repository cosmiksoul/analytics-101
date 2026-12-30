// После полной сборки: node tools/test_personal.cjs
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const course=require('../engine/course.json');
const links=require('../engine/lesson-links.json');
const lessons=course.blocks.flatMap(b=>b.topics.flatMap(t=>t.pages)).filter(p=>p.file);
const base=process.env.A101_TEST_URL || pathToFileURL(path.resolve(__dirname,'../site')+path.sep).href;
const url=name=>new URL(name,base).href;
const file=id=>lessons.find(p=>p.id===id).file+'.html';
const errors=[];
async function open(browser,width) {
  const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce',acceptDownloads:true});
  page.setDefaultTimeout(15000);
  await page.route('https://**',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  page.on('pageerror',err=>errors.push(err.message));
  return page;
}
const fit=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
async function graph() {
  assert.deepEqual(Object.keys(links).sort(), lessons.map(p=>p.id).sort());
  let total=0,cross=0;
  for(const p of lessons) {
    const source=await fs.readFile(path.resolve(__dirname,'../site',file(p.id)),'utf8');
    for(const [key,kind] of [['before','prepare'],['after','apply']]){
      const wanted=links[p.id][key], block=source.split('class="read-links '+kind+'"')[1]?.split('</div>')[0]||'';
      const found=[...block.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
      const suffix=key==='before'?'?from=context':'';
      assert.deepEqual(found,wanted.map(id=>file(id)+suffix),p.id);
      total+=found.length;
      cross+=wanted.filter(x=>x.split('-')[0]!==p.id.split('-')[0]).length;
    }
  }
  console.log(lessons.length,'уроков,',total,'ссылок, между модулями',cross);
}
async function project(page,width) {
  for(let n=1;n<=3;n++) {
    await page.goto(url(file('da-12-'+n)));
    const data=await page.evaluate(async()=>{
      const all=s=>[...document.querySelectorAll(s)], scene=all('.sc-sg'), over=[];
      const click=(q,i=0)=>all(q)[i].click();
      const svg=[];
      for(let k=0;k<scene.length;k++) {
        scene[k].click();
        await new Promise(requestAnimationFrame);
        const figure=document.querySelector('.sc-html svg');
        for(const t of figure.querySelectorAll('text')) {
          const r=t.getBBox();
          if(r.x < -1 || r.x+r.width>401 || r.y < -2 || r.y+r.height>322) over.push(t.textContent);
        }
        svg.push(figure.innerHTML);
      }
      const invalid=all('.ref').filter(a=>!document.getElementById(a.dataset.ref));
      const terms=all('.term').map(el=>el.dataset.g).sort();
      const widgets=all('.df-lab');
      for(const lab of widgets){
        for(const radio of lab.querySelectorAll('input[type=radio]'))radio.click();
        lab.querySelector('.block-hd button').click();
      }
      for(const [q,question] of Object.entries(window.PAGE.questions)){
        const index=question.opts.findIndex(o=>o[1]);
        click('.check[data-q="'+q+'"] [data-i="'+index+'"]');
      }
      const art=document.querySelector('#article').cloneNode(true);
      art.querySelectorAll('pre,.code-hd,.out,.code-note,.sc-hud,.sc-foot,.sc-info,.sc-bar,.sc-nav,.sc-ask,.ask,button,.dl,.mat-all,.soon').forEach(x=>x.remove());
      return {terms,glossary:Object.keys(window.PAGE.glossary).sort(), over,frames:scene.length,distinct:new Set(svg).size,
        widgets:widgets.length,answers:all('.fb.ok').length,invalid:invalid.length,words:art.innerText.split(/\s+/).length};
    });
    assert.equal(data.frames,8);
    assert.ok(data.distinct===8,'Слишком мало разных состояний сцены '+n);
    assert.deepEqual(data.over,[],JSON.stringify(data.over));
    assert.deepEqual(data.terms,data.glossary);
    assert.equal(data.invalid,0);
    assert.equal(data.widgets,2);
    assert.equal(data.answers,6);
    assert.ok(data.words>1950);
    const el=s=>page.locator(s);
    if(n===1) {
      await el('[name=rule]').last().check();
      assert.match(await el('[data-w=journal] .df-result').textContent(),/220\s000/);
      await el('[name=variant]').nth(1).check();
      assert.match(await el('[data-w=keys] .df-result').textContent(),/Нужна сверка/);
    }else if(n===2){
      await el('#df-share').fill('80');
      await el('[name=week]').last().check();
      assert.match(await el('[data-w=mix] .df-result').textContent(),/220\s000/);
      await el('[name=first]').last().check();
      assert.match(await el('[data-w=bridge] .df-result').textContent(),/360\s000/);
    }else{
      await el('#df-fee').fill('50');
      assert.match(await el('[data-w=tariff] .df-result').textContent(),/0,46.*9,54/);
      await el('#df-fee').fill('200');
      assert.match(await el('[data-w=tariff] .df-result').textContent(),/-20,88.*-14,12/);
      await el('[data-w=memo] textarea').first().fill('Тариф требует пересмотра');
      const download=page.waitForEvent('download');
      await el('[data-memo]').click();
      assert.match(await fs.readFile(await (await download).path(),'utf8'),/Тариф требует/);
    }
    await fit(page);
  }
  console.log(width,'DA · 24 шага, 6 интерактивов и 18 ответов');
}
async function openSection(locate, target) {
  if (!await locate(target).isVisible()) await locate('#meSwitch').click();
  await locate(target).click();
  await locate(target+'[aria-current="page"]').waitFor({state:'attached'});
  await locate('#meContent').waitFor();
}
async function personal(browser,width) {
  const page=await open(browser,width);
  const el=s=>page.locator(s), id='da-3-2';
  await page.goto(url('index.html'));
  await el('.to-personal').click();
  await page.waitForLoadState('load');
  assert.ok((await el('#meDone').textContent()).startsWith('Прочитано уроков 0 из '));
  assert.equal(await el('.me-module').count(),course.blocks.filter(b=>b.ready).length);
  assert.match(await el('#meQuickOpen').getAttribute('href'),/#da-1-2$/);
  assert.match(await el('#meQuickLabel').innerText(),/в браузере без установки/);
  assert.doesNotMatch(await el('#meQuickLabel').innerText(),/скачать файлы/);
  assert.match(await el('#meNoInstall').getAttribute('href'),/^cases\.html\?case=/);
  assert.equal(await el('#meTabs a').count(),8);
  assert.equal(await el('#meTabs a[href="#obsidian"]').textContent(),'Obsidian и ИИ');
  assert.equal(await el('.me-tools a[href="survey.html"]').textContent(),'Опрос об учебнике');
  await openSection(el, '#meTabs a[href="#marks"]');
  await el('#meRows a').filter({hasText:'К текущему уроку'}).waitFor();
  assert(await el('#meControls').isHidden());
  await fit(page);
  await page.goto(url(file(id)));
  const para=el('section[data-sec="idea"] > p').first();
  await para.evaluate(p=>{
    const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    let node;
    do {node=walk.nextNode();}while(node&&node.textContent.trim().length<8);
    const range=document.createRange();range.setStart(node,0);range.setEnd(node,Math.min(node.length,45));
    getSelection().removeAllRanges();getSelection().addRange(range);
    p.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
  });
  const button=el('#selTools button').last();
  await button.waitFor({state:'visible'});
  await button.click();
  const dialog=el('dialog.jn-dialog');
  assert.ok((await dialog.locator('blockquote').textContent()).length>3);
  await dialog.locator('textarea').fill('<img src=x onerror=alert(1)> Моя заметка');
  await dialog.locator('button[type=submit]').click();
  await el('#jn-task').check();
  await el('#progBtn').click();
  await el('.prog-page [data-mark]').click();
  await el('#progX').click();
  await page.evaluate(()=>{
    const [key,q]=Object.entries(window.PAGE.questions)[0];
    const wrong=q.opts.findIndex(opt=>!opt[1]);
    document.querySelector('.check[data-q="'+key+'"] [data-i="'+wrong+'"]').click();
  });
  await el('#progBtn').click();
  await el('#jn-count').click();
  await el('.me-row').first().waitFor();
  assert.equal(await el('.me-row img').count(),0);
  assert.match(await el('.me-row').textContent(),/Моя заметка/);
  await el('[data-action=edit]').click();
  await el('.jn-dialog[open] textarea').fill('Сверить строки');
  await el('.jn-dialog[open] [type=submit]').click();
  await el('#meFind').fill('несуществующая');
  assert.equal(await el('.me-row').count(),0);
  await el('#meReset').click();
  assert.equal(await el('#meFind').inputValue(),'');
  assert.ok(await el('#meFind').evaluate(b=>b===document.activeElement));
  await el('#meFind').fill('СТРОКИ');
  assert.equal(await el('.me-row').count(),1);
  await fit(page);
  for(const tab of ['history','marks','practice','review']){
    await openSection(el, '#meTabs a[href="#'+tab+'"]');
    await el('#meRows .me-row').first().waitFor();
    assert.ok((await el('.me-row > a').first().getAttribute('href')).startsWith(file(id)));
    await fit(page);
  }
  // Один файл объединяет и записи кабинета, и результаты двух практикумов.
  await page.evaluate(()=>{
    localStorage.setItem('a101-sql-ok-march','1');
    localStorage.setItem('a101-case-payments','3');
    localStorage.setItem('a101-wb-done-support','1');
  });
  await page.reload();
  const summary=el('#mePractice');
  await openSection(el, '#meTabs a[href="#practice"]');
  await summary.waitFor();
  assert.equal(await summary.locator('[href$="#investigations"] .me-score').innerText(),'1 из 5');
  assert.match(await summary.locator('[href^="sql.html"] .me-score').innerText(),/^1 из /);
  assert.match(await summary.locator('[href^="ltv.html"] .me-score').innerText(),/^0 из /);
  assert.equal(await summary.locator('[href$="#catalog"] .me-score').innerText(),'1 из '+lessons.length);
  assert.equal(await summary.locator('.me-case').getAttribute('href'),'cases.html?case=payments&step=4');
  await el('.me-export').click();
  const promise=page.waitForEvent('download');
  await el('#downloadProgress').click();
  const data=JSON.parse(await fs.readFile(await (await promise).path(),'utf8'));
  assert.equal(data.personal.notes.length,1);
  assert.ok(data.study.practice.includes(id));
  assert.deepEqual(data.labs,{sql:['march'],cases:{payments:3},investigations:['support']});
  await page.close();

  const dest=await open(browser,width), locator=s=>dest.locator(s);
  await dest.goto(url('index.html')+'#progress');
  const put=content=>locator('#importProgress').setInputFiles({name:'notes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(content))});
  await put({...data,personal:{...data.personal,notes:[{...data.personal.notes[0],id:'not-a-lesson'}]}});
  await locator('#importMessage.error').waitFor();
  for(let i=0;i<2;i++){
    await put(data);
    await locator('#importPreview').waitFor();
    assert.match(await locator('#personalStats').textContent(),new RegExp('заметок — '+(1-i)));
    await locator('#mergeProgress').click();
  }
  await locator('#closeProgress').click();
  const restored=await dest.evaluate(()=>({
    sql:localStorage.getItem('a101-sql-ok-march'),
    steps:localStorage.getItem('a101-case-payments'),
    study:localStorage.getItem('a101-wb-done-support'),
    practice:JSON.parse(localStorage.getItem('a101-practice')),
    marks:JSON.parse(localStorage.getItem('a101-marks'))
  }));
  assert.deepEqual(restored,{sql:'1',steps:'3',study:'1',practice:[id],marks:[id]});
  await dest.goto(url('personal.html')+'#marks');
  for(const [section,action,key] of [['marks','unmark','a101-marks'],['practice','undo','a101-practice']]){
    await openSection(locator, '#meTabs a[href="#'+section+'"]');
    const remove=locator('#meRows [data-action="'+action+'"]');
    await remove.press('Enter');
    assert.deepEqual(await dest.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),[]);
    assert.ok(await locator('#meFeedback button').evaluate(b=>b===document.activeElement));
    await dest.keyboard.press('Enter');
    assert.deepEqual(await dest.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),[id]);
    assert.ok(await remove.evaluate(b=>b===document.activeElement));
  }
  await dest.goto(url('personal.html')+'#notes');
  assert.equal(await locator('.me-row').count(),1);
  assert.match(await locator('.me-row').textContent(),/Сверить строки/);
  await locator('[data-action=delete]').click();
  assert.equal(await locator('#meQuote').textContent(),'Сверить строки');
  await locator('#meRemove [value=delete]').click();
  await locator('.me-empty').waitFor();
  assert(await locator('#meControls').isHidden());
  assert.match(await locator('#meRows a').textContent(),/К текущему уроку/);
  await dest.evaluate(()=>{
    const p=A101.lessons['da-3-2'];
    const questions=Object.entries(p.questions).slice(0,2);
    const answers=Object.fromEntries(questions.map(([key,[correct,size]])=>[key,(correct+1)%size]));
    const day=Math.floor(Date.now()/86400000)+2;
    localStorage.setItem(p.id+'-answers',JSON.stringify(answers));
    localStorage.setItem('a101-repeats',JSON.stringify({[p.id+':'+questions[0][0]]:{step:1,due:day}}));
    localStorage.setItem('a101-ltv-ok-'+A101.labs.ltv[0],'1');
  });
  await dest.reload();
  await openSection(locator, '#meTabs a[href="#review"]');
  const review=locator('#meRows .me-row').first();
  await review.waitFor();
  assert.match(await review.innerText(),/С первой попытки верно 0 из 2/);
  assert.match(await review.innerText(),/Ошибка исправлена/);
  assert.match(await review.innerText(),/Отложено 1 · следующее повторение \d+ /);
  assert.match(await review.innerText(),/К повторению 1 вопрос/);
  assert.equal(await locator('#meMore').getAttribute('href'),'review.html');
  assert.equal(await locator('#meContent a[href="review.html"]').count(),1);
  assert.ok((await review.locator('a').getAttribute('href')).startsWith(file('da-3-2')+'#'));
  await openSection(locator, '#meTabs a[href="#practice"]');
  await locator('#mePractice').waitFor();
  assert.match(await locator('#mePractice [href^="ltv.html"] .me-score').innerText(),/^1 из /);
  await locator('[data-action=undo]').click();
  assert.match(await locator('#meRows').innerText(),/Пока нет отметок/);
  assert.equal(await locator('#mePractice [href$="#catalog"] .me-score').innerText(),'0 из '+lessons.length);
  assert.match(await locator('#mePractice [href^="sql.html"] .me-score').innerText(),/^1 из /);
  // Ученик начал маршрут с последнего этапа. В кабинете должны остаться три урока проекта.
  const pathInfo=await dest.evaluate(()=>{
    const route=window.A101.paths.analyst;
    const i=route.stages.length-1;
    localStorage.setItem('a101-path',JSON.stringify('analyst'));
    localStorage.setItem('a101-path-starts',JSON.stringify({analyst:i}));
    return {title:route.title,ids:route.stages[i]};
  });
  assert.deepEqual(pathInfo.ids,['da-12-1','da-12-2','da-12-3']);
  await dest.goto(url('personal.html'));
  await dest.reload();
  assert.equal(await locator('#meRoute').textContent(),pathInfo.title);
  assert.equal(await locator('#meDone').textContent(),'Прочитано уроков 0 из 3');
  assert.equal(await locator('#meResume').getAttribute('href'),file('da-12-1')+'?path=analyst');
  await fit(dest);
  for(const [sel,target] of [['#meChoose','paths.html#analyst'],['review','review.html'],['practice','practice.html?path=analyst']]){
    if(sel!=='#meChoose') await openSection(locator, '#meTabs a[href="#'+sel+'"]');
    const jump=locator(sel==='#meChoose'?sel:'#meMore');
    await jump.waitFor({state:'visible'});
    if(sel==='practice')assert.match(await locator('#meHint').innerText(),/все задания курса/);
    assert.equal(await jump.getAttribute('href'),target);
    await jump.click();
    await dest.waitForURL(url(target));
    await fit(dest);
    await locator('.top a.to-personal[href="personal.html"]').click();
    await dest.waitForURL(url('personal.html'));
  }
  await dest.close();
  console.log(width,'кабинет, заметки, закладки, практика, перенос и удаление OK');
}

async function lists(browser,width) {
  const page=await open(browser,width);
  const el=s=>page.locator(s), tab=id=>openSection(el,'#meTabs a[href="#'+id+'"]');
  await page.goto(url('personal.html')+'#notes');
  assert.ok(await el('#clearLocal').isHidden());
  assert.ok(await el('#meControls').isHidden());
  await page.evaluate(()=>{
    const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
    const now=new Date(), yesterday=new Date(now);
    yesterday.setDate(now.getDate()-1);
    const ids=['da-3-2','da-1-2','bi-1-1'];
    set('a101-last',{id:ids[0],section:'code'});
    set('a101-recent',ids.map((id,i)=>({id,at:i===2?+yesterday:+now})));
    set('a101-notes',ids.map((id,i)=>({id,section:'code',key:'my-note-000'+i,
      quote:i===2?'Сравнить две серии':'',text:'Итоги '+i,at:+now-i})));
    set('a101-marks',Object.keys(A101.lessons).slice(0,24));
    ids.forEach((id,i)=>{
      const [key,[answer,n]]=Object.entries(A101.lessons[id].questions)[0];
      set(id+'-answers',{[key]:i?(answer+1)%n:answer});
    });
  });
  await page.reload();
  assert.equal(await el('#meModule option').count(),3);
  await el('#meModule').selectOption('bi');
  await el('#meFind').pressSequentially('серии');
  assert.equal(await el('.me-row').count(),1);
  assert.match(await el('#meCount').innerText(),/BI · Найдено 1 из 3/);
  await el('#meReset').press('Enter');
  assert.equal(await el('.me-row').count(),3);
  await el('#meFind').fill('Код');
  assert.equal(await el('.me-row').count(),3);
  await el('[data-action=delete]').first().click();
  await page.evaluate(()=>{
    const notes=JSON.parse(localStorage.getItem('a101-notes'));
    notes[0].text='Новая версия';
    localStorage.setItem('a101-notes',JSON.stringify(notes));
  });
  await el('#meRemove [value=delete]').click();
  await el('.me-row').filter({hasText:'Новая версия'}).waitFor();
  await fit(page);
  await tab('review');
  await el('#meDue').check();
  assert.equal(await el('.me-row').count(),2);
  assert.equal(await el('#meContent a[href="review.html"]').count(),1);
  await el('#meModule').selectOption('da');
  assert.equal(await el('.me-row').count(),1);
  await el('#meFind').fill('---');
  assert.ok(await el('.me-empty').isVisible());
  await el('#meReset').click();
  assert.equal(await el('.me-row').count(),3);
  assert.equal(await el('#meDue').isChecked(),false);
  await tab('history');
  assert.deepEqual(await el('.me-day').allTextContents(),['Сегодня','Вчера']);
  assert.equal(await el('article.me-row time').count(),3);
  assert.equal(await el('.me-row a').first().getAttribute('href'),file('da-3-2')+'#code');
  await tab('marks');
  await el('[data-action=more]').press('Enter');
  assert.equal(await el('.me-row').count(),24);
  assert.ok(await el('.me-row a').nth(20).evaluate(a=>document.activeElement===a));
  await fit(page);
  if(width<915){
    const menu=el('#meSwitch');
    assert.ok(await menu.evaluate(b=>document.elementFromPoint(innerWidth/2,b.getBoundingClientRect().top+16)?.closest('#meSwitch')===b));
    await menu.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    assert.ok(await menu.evaluate(b=>document.activeElement===b));
  }
  await tab('overview');
  assert.equal(await el('#meResume').getAttribute('href'),file('da-3-2')+'#code');
  await el('.me-recap').click();
  await el('#meControls').waitFor();
  await el('#meDataTitle').press('Enter');
  assert.ok(await el('#clearLocal').isVisible());
  await tab('notes');
  assert.ok(await el('#clearLocal').isHidden());
  await page.close();
  console.log(width,'поиск, фильтры, история, длинные списки, смена раздела и данные OK');
}

(async()=>{
  await graph();
  const browser=await chromium.launch();
  try{
    for(const w of [320,390,768,1366]){
      const page=await open(browser,w);
      await project(page,w);
      await page.close();
      if(w===320 || w===1366)await personal(browser,w);
      await lists(browser,w);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
