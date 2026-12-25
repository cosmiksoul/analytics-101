// Из корня проекта после сборки выполните node tools/test_bi_project.cjs (нужен Playwright).
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const site=path.resolve(__dirname,'..','site'),qa=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bi-project-'));
async function run(){
 const browser=await chromium.launch();
 const errors=[],steps=[];
 try{
 for(const w of [320,390,1280]){
  const p=await browser.newPage({viewport:{width:w,height:820},reducedMotion:'reduce',acceptDownloads:true});
  p.setDefaultTimeout(22000);
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('https://**',route=>route.abort());
  const btn=k=>p.locator('[data-do="'+k+'"]');
  const op=k=>btn(k).evaluate(b=>b.click());
  const txt=async()=> (await p.locator('.pj-canvas').innerText()).replace(/\s/g,'');
  const check=async s=>assert.ok((await txt()).includes(s),s+' not found in '+(await txt()).slice(0,320));
  const size=async()=>{const a=await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('.pj-preview,.pj-stats,.pj-item,.pj-filter')].filter(r=>r.scrollWidth>r.clientWidth+1).map(r=>r.className)]);assert.deepEqual(a,[w])};
  for(let mode=1;mode<=3;mode++){
    const name=fs.readdirSync(site).find(n=>n.startsWith('bi-12-'+mode+'-'));
    await p.goto(pathToFileURL(path.resolve(site,name)).href);
    await check('10000₽');await check('07:30');await size();
    if(mode===1){
      await op('gross-1');await check('13000₽');
      await op('date-1');await check('11000₽');
      await op('compare-1');await check('10мая');
      await op('allow-1');await check('ложнуюпросадку');
      await op('reset');await check('10000₽');
    }else{
      if(mode===2){
        await op('order-1');assert.equal(await p.locator('.pj-filter span').first().innerText(),'Сад');
        await op('chart-1');await size();await op('show-1');assert(!(await txt()).includes('5из7'));await op('show-0');
        await op('width');await size();await op('width');
      }else{
        assert(await btn('fixed').isDisabled());
        await op('partial');await check('6500₽');await check('5из7');await check('Нетстрок');
        assert(await btn('save').isDisabled());await op('select-2');await check('Нетданных');
        await op('last');await check('175');await op('all');await op('fixed');await check('07:50');
        assert(!(await btn('save').isDisabled()));await check('10000₽');await check('−500₽');await check('+500₽');
      }
      await check('5из7');
      await btn('select-0').focus();await p.keyboard.press('Enter');await check('2из3');await check('243');await check('Вклад0₽');await size();
      await op('last');await check('172');await check(mode===2?'5000₽':'3000₽');
      await op('select-2');await check('246');await check('247');await check('1из2');await op('all');await check('5из7');
    }
    const note='Тест <данные> & "отчёт" № 243';
    await p.locator('.pj-root textarea').fill(note);
    const prom=p.waitForEvent('download');await op('save');const d=await prom;
    const dest=path.join(qa,'out-'+w+'-'+d.suggestedFilename());await d.saveAs(dest);
    const file=fs.readFileSync(dest,'utf8');
    if(mode===1){assert(file.includes(note));assert(file.includes('24 мая'));assert(file.includes('18')||file.includes('17 мая'))}
    else{
      assert(file.includes('.pj-canvas{display:grid'));await p.goto(pathToFileURL(dest).href);
      assert.equal(await p.locator('.pj-memo').innerText(),note);
      await check(mode===2?'07:30':'07:50');await check('10000₽');await check('5из7');await size();
      await op('select-0');await check('2из3');await check('№243');await op('last');await check('172');await size();
      await op('all');await check('5из7');await p.screenshot({path:path.join(qa,'report-'+mode+'-'+w+'.png'),fullPage:true});
    }
    steps.push({w,mode,ok:true});
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);console.log('Проверено '+steps.length+' вариантов выгрузки');
 fs.writeFileSync(path.join(qa,'project.json'),JSON.stringify({steps,errors}));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
