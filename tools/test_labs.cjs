// node tools/test_labs.cjs после полной сборки
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs/promises');
const path = require('node:path');
const cases = require('../engine/labs/cases.json');
const {tasks} = require('../site/warpbook.json');
const ltv = require('../site/ltv.json');
const course = require('../engine/course.json');
const chapters = course.blocks.flatMap(b => b.topics).filter(t => t.pages.some(p => p.file));
const dir = pathToFileURL(path.resolve(__dirname, '../site') + path.sep).href;
const errors = [];

async function run(browser, width) {
  const page = await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
  page.setDefaultTimeout(16000);
  await page.route('https://**', r => r.abort());
  page.on('pageerror', e => errors.push(e.message));
  const el = selector => page.locator(selector);
  const go = file => page.goto(dir + file);
  async function fit(name) {
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(scroll <= width+1, name+' '+width+' overflow '+scroll);
  }
  await go('index.html');
  assert.equal(await el('.program-tail a[href="map.html"]').count(), 1);
  const drawer = width < 915 ? 'phone' : 'labs';
  await el('course-nav [aria-controls="'+drawer+'"]').click();
  if (drawer==='phone') await el('course-nav [aria-controls="phone-labs"]').click();
  for (const link of ['sql.html','ltv.html','cases.html','practice.html#investigations']) {
    assert(await el('course-nav #' + drawer + ' a[href="' + link + '"]').isVisible(),link);
  }
  await el('course-nav #' + drawer + ' a[href="sql.html"]').click();
  await page.waitForURL('**/sql.html');
  await el('#launch').waitFor();
  await fit('SQL');
  assert.equal(await el('.tasks a').count(), tasks.length);
  await page.evaluate(id=>localStorage.setItem('a101-sql-ok-'+id,'1'),tasks[0].id);
  await page.reload();
  assert.equal(await el('#task h2').innerText(),tasks[1].title);
  await go('sql.html?task='+tasks[0].id);
  assert.equal(await el('#task h2').innerText(),tasks[0].title);
  await page.evaluate(ids=>ids.forEach(id=>localStorage.setItem('a101-sql-ok-'+id,'1')),tasks.map(t=>t.id));
  await go('sql.html');
  assert.match(await el('#task').innerText(),/Все задания решены/);
  for (const task of tasks) {
    const target = el('.tasks [data-task="'+task.id+'"]');
    const summary = target.locator('..').locator('summary');
    if (!await target.isVisible()) await summary.click();
    await target.click();
    assert.equal(await el('#task h2').innerText(),task.title);
    assert.equal(await el('#launch').getAttribute('href'),'https://cosmiksoul.github.io/warpbook/?course=analytics-101&task='+task.id);
    await el('.task-note summary').last().click();
    await fit('query '+task.id);
  }
  await el('.labSwitch a[href="ltv.html"]').click();
  await page.waitForURL('**/ltv.html');
  assert.deepEqual(JSON.parse(await el('#lab-data').textContent()), ltv);
  for (const task of ltv.tasks) {
    await el('#task-list [data-task="' + task.id + '"]').click();
    assert.equal(await el('#task h2').innerText(), task.title);
    assert.equal(await el('#launch').getAttribute('href'), 'https://cosmiksoul.github.io/retention-calculator/?course=analytics-101&task=' + task.id);
    assert.equal(await el('#task .lab-lesson').getAttribute('href'), ltv.lessons[task.lesson].url);
    await fit('LTV ' + task.id);
  }
  await go('da-3-2-join.html');
  await el('.lab-related a[href^="map.html"]').evaluate(a => a.click());
  await page.waitForURL('**/map.html?lesson=da-3-2');
  await fit('map');
  assert.equal(await el('.station').count(),chapters.length);
  assert.match(await el('.map-lesson.marked').innerText(),/JOIN/);
  const relatedVisible = el('.map-relations [data-go]:visible');
  const directCount = await relatedVisible.count();
  assert.ok(directCount > 0);
  const moreRelations = el('.map-more summary');
  assert.equal(await el('.map-more[open]').count(), 0);
  await moreRelations.click();
  assert.ok(await relatedVisible.count() > directCount);
  await moreRelations.click();
  assert.equal(await relatedVisible.count(), directCount);
  const checkLines = async () => {
    const paths = await el('#connections path').count();
    assert.equal(paths,await el('.station.related').count());
    assert.ok(paths > 0);
    assert.equal(await el('#connections path[d*="NaN"]').count(),0);
  };
  await checkLines();
  if (width===320 || width===1366) {
    // Every station opens the relevant lessons; links are allowed to be added later for new chapters.
    const empty = await page.evaluate(() => {
      const bad = [];
      for (const station of document.querySelectorAll('.station')) {
        station.click();
        if (!document.querySelector('.map-lesson') || station.getAttribute('aria-pressed') !== 'true') bad.push(station.dataset.unit);
      }
      return bad;
    });
    assert.deepEqual(empty,[]);
  }
  await el('#map-find').fill('qwertyxx');
  assert.equal(await el('#map-hits button').count(),0);
  await el('#map-find').fill('вероятность');
  await el('#map-find').press('Enter');
  await checkLines();
  const related = el('.map-relations [data-go]').first();
  const id = await related.getAttribute('data-go');
  await related.click();
  assert.ok(page.url().endsWith('?lesson='+id));
  await page.goBack();
  assert.ok(!page.url().endsWith('?lesson='+id));
  await fit('relations');
  await go('da-1-1-jupyter-kernel.html');
  await el('#aiBtn').click();
  await fit('AI menu');
  await el('#aiMenu a[href="cases.html?case=club"]').click();
  await el('#case-work h2').waitFor();
  await go('cases.html');
  await fit('case list');
  assert.equal(await el('.case-entry').count(),cases.length);
  // Переносы между абзацами и неразрывные пробелы не меняют постановку.
  const normalize = text => text.replace(/\s+/g,'');
  for (const c of (width===320||width===1366 ? cases : cases.slice(0,1))) {
    const entry = el('[data-case="'+c.key+'"]');
    const lead = normalize(c.lead);
    assert.ok(normalize(await entry.innerText()).includes(lead),c.key+' · превью');
    async function checkBrief(index) {
      const step = c.steps[index];
      const where = c.key+' · '+(step ? 'шаг '+(index+1) : 'итог');
      const brief = el('#investigation .case-brief');
      assert.equal(await brief.count(),1,where);
      assert.ok(await brief.isVisible(),where);
      assert.equal(normalize(await brief.locator('p').innerText()),lead,where);
      assert.equal(normalize(await brief.locator('strong').innerText()),normalize(c.lead.split('\n')[1]),where);
      const prior=el('.case-findings li');
      assert.deepEqual((await prior.allInnerTexts()).map(normalize),
        c.steps.slice(0,index).map(s=>normalize(s.finding)),where+' · только пройденные шаги');
      await el(step ? '.case-answer button' : '#restart-case').scrollIntoViewIfNeeded();
      const {top,bottom}=await brief.evaluate(node=>{
        const box=node.getBoundingClientRect();
        return {top:box.top-document.querySelector('course-nav').getBoundingClientRect().bottom,
          bottom:box.bottom-innerHeight};
      });
      assert.ok(top>=-1 && bottom<=1,where+' · условие видно при прокрутке');
      if (step) {
        const question = el('.case-answer legend');
        assert.ok(await question.isVisible(),where);
        assert.equal(normalize(await question.innerText()),normalize(step.question),where);
      } else {
        assert.ok(await el('.case-report').isVisible(),where);
      }
    }
    await entry.click();
    await el('#case-work h2').waitFor();
    for (let i=0;i<c.steps.length;i++) {
      const s=c.steps[i], button=el('.case-answer button');
      await checkBrief(i);
      assert.equal((await el('#case-work h2').innerText()).replaceAll('\u00a0',' '),s.title);
      if (s.guide) {
        await el('.case-guide summary').click();
        assert.equal(await el('.case-guide li').count(),s.guide.length);
        await fit(c.key+' guide '+i);
      }
      if (i===0 && c.files) {
        const files=el('.case-downloads a[download]');
        assert.equal(await files.count(),c.files.length);
        for (const [j,[file]] of c.files.entries()) {
          const [download]=await Promise.all([page.waitForEvent('download'),files.nth(j).click()]);
          assert.equal(download.suggestedFilename(),file);
          const original=path.resolve(__dirname,'../engine/labs/files',file);
          assert.deepEqual(await fs.readFile(await download.path()),await fs.readFile(original));
        }
      }
      assert.ok(await el('.step-nav button').nth(i+1).isDisabled());
      if (s.options) {
        await el('input[name=answer]').nth(s.options.findIndex(o=>o[1])).check();
      } else {
        await el('input[name=answer]').fill('99999');
      }
      await button.click();
      assert.equal(await el('#feedback.again').count(),1);
      assert.equal(await el('.case-findings li').count(),i);
      assert.ok(await el('.step-nav button').nth(i+1).isDisabled());
      if (s.options) await el('input[name=answer]').nth(s.options.findIndex(o=>!o[1])).check();
      else await el('input[name=answer]').fill(String(s.answer).replace('.',','));
      await button.click();
      assert.equal(await el('#feedback.correct').count(),1);
      await fit(c.key+' '+i);
      await button.click();
      if (i===0) await page.reload();
    }
    await checkBrief(c.steps.length);
    if (c.pandas) {
      await el('.case-report summary').first().click();
      assert.equal(await el('.case-report code').textContent(),c.pandas.join('\n'));
      await fit(c.key+' pandas');
    }
    await el('.case-report summary').last().click();
    assert.equal(await el('.case-report .lab-lesson').count(),c.steps.length);
    await checkBrief(c.steps.length);
    await fit('report');
    await el('.case-report .btn').click();
    await el('#case-list').waitFor();
    assert.match(await entry.innerText(),/✓ Разбор/);
    // После прохождения доступны прямые ссылки на каждый шаг и итог.
    for (let i=0;i<=c.steps.length;i++) {
      await go('cases.html?case='+c.key+'&step='+(i+1));
      await checkBrief(i);
    }
    await el('#restart-case').click();
    await checkBrief(0);
    await go('cases.html');
  }
  console.log(width,'OK');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const width of [320,390,768,1366]) await run(browser,width);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
