// Проверка пилотной главы. Сначала собрать сайт. node tools/test_ai.js [папка-для-снимков]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const site = path.resolve(__dirname, '../site');
const lessons = require('../engine/course.json').blocks.find(b=>b.key==='ai').topics[0].pages;
const shots = process.argv[2];
if(shots)fs.mkdirSync(shots,{recursive:true});
const url = name => pathToFileURL(path.join(site,name+'.html')).href;
const save=async(el,file)=>{if(shots)await el.screenshot({path:path.join(shots,file+'.png'),animations:'disabled',timeout:8500})};
async function check(browser,n,width){
  const page=await browser.newPage({viewport:{width,height:width<600?850:980},reducedMotion:'reduce'});
  page.setDefaultTimeout(5800);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://**',r=>r.abort());
  await page.goto(url(lessons[n-1].file),{waitUntil:'domcontentloaded'});
  await page.locator('.ai-scene text').first().waitFor({state:'attached'});
  assert.equal(await page.locator('.check').count(),5);
  assert.equal(await page.locator('.ai-lab .ai-msg').count(),2);
  assert.equal(await page.locator('.sc-sg').count(),8);
  assert.equal(await page.locator('.matlist a[download]').count()>=6,true);
  const missing=await page.evaluate(()=>{
    const keys=Array.from(document.querySelectorAll('.term'),e=>e.dataset.g).sort();
    const gloss=Object.keys(window.PAGE.glossary).sort();
    return [keys.join(),gloss.join(),[...document.querySelectorAll('.ref')].filter(el=>!document.getElementById(el.dataset.ref)).length]
  });
  assert.equal(missing[0],missing[1]);assert.equal(missing[2],0);
  if(width===360)await page.evaluate(()=>document.documentElement.dataset.theme='light');
  for(let k=0;k<8;k++){
    await page.locator('.sc-sg').nth(k).click();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const res=await page.evaluate(()=>{
      const svg=document.querySelector('.ai-scene');
      const clipped=[...svg.querySelectorAll('text')].filter(e=>{const b=e.getBBox();return b.x< -1||b.y< -1||b.x+b.width>373||b.y+b.height>325}).map(e=>e.textContent);
      const over=[...document.querySelectorAll('.ai-shell,.sc-stage,.ai-result,.sc-panel,.ai-viz')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3).map(e=>e.className);
      return [document.documentElement.scrollWidth,clipped,over,document.querySelector('.sc-sg.now').dataset.s];
    });
    assert.deepEqual(res,[width,[],[],String(k)],JSON.stringify({n,width,k,res}));
    if((width===360||width===1366)&&k===[0,3,3,4][n])await save(page.locator('.sc-stage'),'scene-'+n+'-'+width);
    if(k===0&&width===1366)await save(page.locator('#scene'),'intro-'+n);
  }
  await page.locator('#sc-fs').click();await page.locator('#sc-close').click();
  const lab=page.locator('[data-w="lab"]'),test=page.locator('[data-w="test"]');
  const press=(widget,key,value)=>widget.locator('[data-key="'+key+'"][data-val="'+value+'"]').click();
  const say=async(widget,match)=>assert.match(await widget.locator('.ai-msg').innerText(),match);
  const slider=async(widget,key,val)=>{
    const el=widget.locator('input[data-input="'+key+'"]');
    await el.focus();
    await el.press('Home');
    const min=Number(await el.getAttribute('min'));
    for(let i=min;i<val;i++)await page.keyboard.press('ArrowRight');
    assert.equal(await el.inputValue(),String(val));
  };
  if(width===360||width===1366)await save(lab,'lab-'+n+'-'+width);
  if(n===1){
    await say(lab,/29 мин/);
    await press(lab,'show',0);await say(lab,/не восстановить/);
    await press(lab,'ask',1);await say(lab,/42 мин/);
    await press(lab,'now','11:58');await say(lab,/ещё не пришла/);
    await press(lab,'now','12:00');await say(lab,/42 мин/);
    await press(lab,'order',1314);await press(lab,'now','12:06');await say(lab,/ещё не пришла/);
    await press(lab,'now','12:07');await say(lab,/36 мин/);
    await press(lab,'now','12:12');await press(lab,'ask',2);await say(lab,/33 мин/);
    for(const [idx,r] of [/первой фразе/,/вину/,/13 минут/].entries()){await press(test,'pick',idx);await say(test,r)}
  }
  if(n===2){
    await say(lab,/жребию — 29/);
    await press(lab,'t','0.5');await say(lab,/жребию — 44/);
    await press(lab,'t',1);
    const el=lab.locator('input');await el.focus();
    for(let i=0;i<5;i++)await page.keyboard.press('ArrowLeft');
    assert.equal(await el.inputValue(),'60');await say(lab,/жребию — 29/);
    await page.keyboard.press('ArrowLeft');await say(lab,/жребию — 44/);
    await press(lab,'mode','max');await say(lab,/Лидер — 44/);
    await press(lab,'mode','sample'); await press(lab,'set',2);await slider(lab,'draw',15);
    await say(lab,/жребию — 44/);await press(lab,'t',0.5);await say(lab,/жребию — 29/);
    await press(test,'n',20);assert.equal(await test.locator('.ai-grid div').count(),20);
    await press(test,'t','0.5');await say(test,/19,57%/);await press(test,'set',2);await say(test,/81,82%/);
  }
  if(n===3){
    await say(lab,/мест — 4/);
    await press(lab,'p4',1);await say(lab,/Не хватает мест — 8/);
    await press(lab,'p3',1);await say(lab,/Нет обязательных/);
    await press(lab,'q',2);await say(lab,/мест — 8/);
    await slider(lab,'reserve',20);await say(lab,/Ровно 64/);
    await page.keyboard.press('ArrowRight');await say(lab,/Не хватает мест — 1/);
    await say(test,/Не вошли обе/);await press(test,'start',2);await say(test,/Обе записи на месте/);
    await slider(test,'space',29);await say(test,/хотя бы 30/);
  }
  for(const w of [lab,test]){
    assert(await w.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await w.locator('[data-reset]').click()
  }
  const opts=await page.evaluate(()=>Object.values(window.PAGE.questions).map(q=>q.opts.findIndex(o=>o[1])));
  for(const [i,opt] of opts.entries())await page.locator('.check').nth(i).locator('.choice').nth(opt).click();
  assert.equal(await page.locator('.fb.ok').count(),5);
  await page.locator('.ai-explain summary').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.deepEqual(errors,[]);
  console.log('OK',n,width,'px');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [1366,360,320,768,1024]){
      const results=await Promise.allSettled([1,2,3].map(n=>check(browser,n,width)));
      for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
      if(process.exitCode)break;
    }
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
