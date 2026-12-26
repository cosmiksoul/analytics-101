// Run against the two static builds on one origin (see LABS.md).
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const site = process.env.LABS_ORIGIN || 'http://127.0.0.1:8469';
const course = site + '/analytics-101/';
const base = site + '/warpbook/?course=analytics-101&case=';
const cases = {
  support: {first:'82', second:'71.25', range:20, result:'88'},
  funnel: {first:'800', second:'1230', result:'1200'},
  discount: {first:'1000', second:'24', range:50, result:'30'},
  payments: {first:'3600', second:'2200', result:'-600'},
  forecast: {first:'12:17', second:'9', range:50, result:'12.5'}
};

(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({viewport:{width:1280, height:830}, reducedMotion:'reduce'});
    await ctx.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
    const errors = [];
    ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const home = await ctx.newPage();
    await home.goto(course + 'practice.html');
    assert.equal(await home.locator('.hub-formats a').count(), 5);
    assert.equal(await home.locator('#hub-next').evaluate(a=>a.href),base+'support');
    assert.equal(await home.locator('.hub-book [download]').count(),5);
    assert.equal(await home.locator('.hub-book details li').count(),15);
    await home.evaluate(() => {
      for (const id of ['discount','forecast']) localStorage.setItem('a101.warpbook.book.'+id+'.work.quackbook.report',JSON.stringify({blocks:[{}]}));
    });
    await home.reload();
    assert.deepEqual(await home.locator('#hub-resume a').evaluateAll(as=>as.map(a=>a.href)),[base+'discount',base+'forecast']);
    await home.evaluate(() => {
      for (const id of ['discount','forecast']) localStorage.removeItem('a101.warpbook.book.'+id+'.work.quackbook.report');
    });
    await home.reload();
    assert.deepEqual(await home.locator('[data-investigate]').evaluateAll(els => els.map(el => el.dataset.investigate)), Object.keys(cases));
    const legacy = ['quackbook.report', 'a101.warpbook.quackbook.report'];
    await home.evaluate(keys => keys.forEach(key => localStorage.setItem(key, 'untouched')), legacy);
    const see = async p => {
      await p.locator('#totals tbody tr').first().waitFor();
      await p.locator('#compare tbody tr').first().waitFor();
      await p.locator('#model .chart svg, #model tbody tr').first().waitFor();
      assert.deepEqual(await p.locator('.result-error,.course-error').allInnerTexts(), []);
      assert.equal(await p.locator('.lab-index nav a').count(), 4);
    };
    const fit = async p => {
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Page overflow at ' + p.url());
    };
    for (const [id, check] of Object.entries(cases)) {
      const row = home.locator('#book-' + id);
      const short = await ctx.newPage();
      await short.goto(course + 'cases.html?case=' + id);
      assert.equal(await short.locator('[data-investigate]').evaluate(a => a.href),base + id);
      await short.close();
      const [p] = await Promise.all([ctx.waitForEvent('page'),row.locator('[data-investigate]').click()]);
      await see(p);
      assert.equal(p.url(), base + id);
      const has = (block, value) => p.locator('#' + block + ' tbody').getByText(value,{exact:true}).first().waitFor();
      await has('totals', check.first);
      await p.locator('#notes .text-block').click();
      await p.locator('#notes textarea').fill('Версия ' + id);
      await p.locator('#notes textarea').press('Tab');
      await p.locator('#compare .lab-experiment button').nth(1).click();
      await has('compare',check.second);
      if (id === 'funnel') {
        await p.locator('#model .lab-experiment button').nth(1).click();
        await has('model','770');
      }
      if (check.range !== undefined) {
        const input = p.locator('#model input[type=range]');
        await input.fill(String(check.range));
        if (id !== 'forecast') {
          const label = id === 'discount' ? '30 ₽' : '88%';
          await p.waitForFunction(label => [...document.querySelectorAll('#model .chart text')].at(-1)?.textContent === label, label);
          await p.locator('#model .widget-view-toggle button').first().click();
        }
      } else {
        await p.locator('#model .lab-experiment button').last().click();
      }
      await has('model',check.result);
      if (id === 'discount') assert.equal(await p.locator('#model tbody tr:last-child td:last-child').textContent(), '30');
      if (id === 'payments') await has('model','704');
      if (id === 'funnel') assert.deepEqual(await p.locator('#model td').allTextContents(),['0','0','1200']);
      if (id === 'support') {
        await p.locator('#compare .widget-sql-toggle').click();
        const editor = p.locator('#compare .cm-content');
        await editor.click();
        await editor.press('ControlOrMeta+End');
        await p.keyboard.insertText(' LIMIT 1');
        await p.locator('#compare .cell-cancel').waitFor();
        assert.ok(await p.locator('#compare .lab-experiment button').first().isDisabled());
        await p.locator('#compare .cell-run').click();
        await p.waitForFunction(()=>document.querySelectorAll('#compare tbody tr').length === 1);
        await p.locator('.mode-toggle button').last().click();
        await p.locator('.run-btn').click();
        await p.locator('.result-panel .grid-row').first().waitFor();
        await p.locator('.mode-toggle button').first().click();
        await see(p);
        for (const [selector, name] of [['.csv','support.csv'],['.lab-extra [download]','support.zip'],['.report-toolbar button:text-is("сохранить")','support-work.json']]) {
          const [download] = await Promise.all([p.waitForEvent('download'),p.locator(selector).click()]);
          assert.equal(download.suggestedFilename(),name);
          const bytes = await fs.readFile(await download.path());
          if (name.endsWith('.json')) assert.ok(JSON.parse(bytes).blocks.some(b=>b.markdown==='Версия support'));
          else assert.ok(bytes.length > 100);
        }
      }
      await p.locator('.lab-switch').click();
      await p.waitForURL(base + id + '&review=1');
      await see(p);
      assert.equal(await p.locator('#notes,#answer').count(),0);
      assert.ok((await p.locator('#decision').innerText()).length>100);
      await p.locator('.lab-switch').click();
      await p.waitForURL(base + id);
      await see(p);
      assert.equal(await p.locator('#notes .text-block').innerText(),'Версия ' + id);
      await has('model',check.result);
      await p.setViewportSize({width:360,height:800});
      await fit(p);
      await p.locator('.lab-chapters button').click();
      await p.locator('.lab-index [href="#decision"]').click();
      assert.equal(await p.locator('.lab-selfcheck li').count(),3);
      assert.match(await p.locator('#brief').innerText(),/Ваш результат/);
      await p.locator('.lab-finish').click();
      await p.locator('.lab-selfcheck [role=alert]').waitFor();
      assert.equal(await p.evaluate(id=>localStorage.getItem('a101-wb-done-'+id),id),null);
      assert.equal(await p.locator('.lab-finish').getAttribute('aria-pressed'),'false');
      if (id === 'discount') {
        await p.locator('.lab-selfcheck input').check();
      } else {
        const answer = p.locator('#answer');
        if (id === 'support') {
          await answer.locator('.text-block').click();
          await answer.locator('textarea').fill('   …  ');
          await answer.locator('textarea').press('Tab');
          await p.locator('.lab-finish').click();
          assert.equal(await p.locator('.lab-finish').getAttribute('aria-pressed'),'false');
        }
        await answer.locator('.text-block').click();
        await answer.locator('textarea').fill('Проверил расчёт и записал вывод по данным ' + id);
        await answer.locator('textarea').press('Tab');
      }
      await p.locator('.lab-finish').click();
      await row.locator('[data-investigate]').filter({hasText:'Пройдено'}).waitFor();
      await p.close();
      console.log(id, 'OK');
    }
    assert.equal(await home.locator('[data-format=books] .hub-status').textContent(),'✓ Все пройдены');
    assert.equal(await home.locator('[data-format=cases] .hub-status').textContent(),'0 из 9');
    assert.deepEqual(await home.evaluate(keys => keys.map(k=>localStorage.getItem(k)), legacy), ['untouched','untouched']);
    await home.setViewportSize({width:320,height:760});
    await fit(home);
    await home.locator('[data-format=tasks]').click();
    await home.locator('#taskQuery').fill('Конверсия упала после релиза');
    await home.locator('#taskList a[href="#book-funnel"]').waitFor();
    assert.match(await home.locator('#taskCount').innerText(),/Исследования — [1-5]/);
    // Перенос в другой профиль браузера с уже открытым блокнотом.
    await home.goto(course + 'index.html#progress');
    const [download] = await Promise.all([home.waitForEvent('download'),home.locator('#downloadProgress').click()]);
    const progress = await fs.readFile(await download.path());
    assert.deepEqual(JSON.parse(progress).labs.investigations,Object.keys(cases));
    assert.doesNotMatch(progress.toString(), /Версия support|quackbook|SELECT \*/);
    const recipient = await b.newContext({viewport:{width:390,height:840},reducedMotion:'reduce'});
    await recipient.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
    recipient.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const book = await recipient.newPage();
    await book.goto(base+'support');
    await see(book);
    const finish = book.locator('.lab-finish');
    assert.equal(await finish.getAttribute('aria-pressed'),'false');
    await book.locator('#notes .text-block').click();
    await book.locator('#notes textarea').fill('Свой черновик');
    await book.locator('#notes textarea').press('Tab');
    const target = await recipient.newPage();
    await target.goto(course + 'index.html#progress');
    await target.locator('#importProgress').setInputFiles({name:'progress.json', mimeType:'application/json',buffer:progress});
    await target.locator('#importPreview').waitFor();
    assert.match(await target.locator('#importStats').innerText(),/Исследований — 5/);
    await target.locator('#mergeProgress').click();
    await book.locator('.lab-finish[aria-pressed="true"]').waitFor();
    assert.equal(await book.locator('#notes .text-block').innerText(),'Свой черновик');
    await target.goto(course+'practice.html#investigations');
    assert.equal(await target.locator('[data-format=books] .hub-status').textContent(),'✓ Все пройдены');
    await finish.click();
    await target.locator('[data-format=books] .hub-status').filter({hasText:'4 из 5'}).waitFor();
    await recipient.close();
    console.log('Progress across browser profiles and live Warpbook update OK');
    await home.goto(base+'..%2Finvalid');
    await home.locator('.course-error').waitFor();
    assert.deepEqual(errors,[]);
    console.log('5 investigations, notebook export, separate drafts, mobile and course navigation OK');
  } finally { await b.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
