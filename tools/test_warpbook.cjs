// Проверка пары статических сборок. См. LABS.md.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const site = process.env.LABS_ORIGIN || 'http://127.0.0.1:8469';
const course = site + '/analytics-101/';
const wb = site + '/warpbook/';
const {tasks, packs} = require('../site/warpbook.json');
const errors = [];

async function sql(page, query) {
  const box = page.locator('.cm-content').first();
  await box.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(query);
  await page.locator('.run-btn').click();
}

(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({viewport:{width:1280, height:860}, reducedMotion:'reduce'});
    await ctx.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
    ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const home = await ctx.newPage();
    await home.goto(course + 'sql.html');
    await home.evaluate(() => {
      localStorage.setItem('quackbook.report', JSON.stringify({version:1,blocks:[]}));
      localStorage.setItem('quackbook.sqlHistory','["SELECT 42"]');
    });
    const [page] = await Promise.all([ctx.waitForEvent('page'), home.locator('#launch').click()]);
    page.on('requestfailed', r => console.error('failed',r.url().slice(0,120),r.failure()?.errorText));
    page.setDefaultTimeout(18000);
    const status = page.locator('.course-actions [role=status]');
    for (let i=0;i<tasks.length;i++) {
      const t = tasks[i];
      if (i === 15) await page.setViewportSize({width: 375,height:815});
      if (i) await page.locator('.course-next').click();
      await page.waitForURL(wb + '?course=analytics-101&task=' + t.id);
      await page.locator('.run-btn, .course-bar a[href$="sql.html"]').first().waitFor();
      if (!await page.locator('.run-btn').count()) throw Error((await page.locator('body').innerText()).slice(0,480));
      assert.equal(await page.locator('.course-links strong').textContent(), t.title);
      assert.equal(await page.locator('.course-links a').first().getAttribute('href'), '/analytics-101/sql.html?task=' + t.id);
      const body = await page.locator('body').innerText();
      for (const table of Object.keys(packs[t.pack])) assert.ok(body.includes(table+'.csv'), table);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),true, 'overflow ' + t.id);
      assert.ok(await page.locator('.run-btn').evaluate(b => b.getBoundingClientRect().top < innerHeight),'editor below fold');
      await page.locator('.run-btn').click();
      await page.waitForFunction(() => document.querySelector('.course-actions .retry') || document.querySelector('.course-actions .solved') ||
        document.querySelector('.course-actions [role=status]')?.innerText.includes('Исправьте'));
      assert.ok(await page.locator('.course-actions .retry').count(), t.id+' '+(await status.innerText()));
      await sql(page, t.solution);
      try {
        await page.locator('.course-actions .solved').waitFor({timeout: 6500});
      } catch {
        const txt = await page.locator('body').innerText();
        throw Error(t.id + ' ' + await status.innerText() + '\n' + txt.slice(-740));
      }
      await home.waitForFunction(id => localStorage.getItem('a101-sql-ok-'+id) === '1', t.id);
      assert.equal(await home.locator('#task-count').innerText(), 'Решено ' + (i+1) + ' из ' + tasks.length);
      if (i === 0) {
        await page.locator('.cm-content').first().click();
        await page.keyboard.insertText('x');
        assert.equal(await page.locator('.course-actions .solved').count(),0);
      }
      if (t.id === 'promo') {
        await sql(page, "SELECT COUNT(*) FROM orders WHERE promo_code IS NULL");
        await page.locator('.course-actions .retry').waitFor();
        assert.ok((await page.locator('.grid-scroll').last().innerText()).includes('190'));
        await sql(page, "SELECT COUNT(*) FROM orders WHERE promo_code = ''");
        await page.waitForFunction(() => /\b7\b/.test([...document.querySelectorAll('.grid-scroll')].at(-1)?.innerText));
      }
      console.log('OK',t.id,t.expected.length);
    }
    const original = await home.evaluate(() => [localStorage.getItem('quackbook.sqlHistory'),localStorage.getItem('quackbook.report')]);
    assert.deepEqual(original,['["SELECT 42"]','{"version":1,"blocks":[]}']);
    await page.goto(wb + '?course=analytics-101&task=unknown');
    await page.getByText('К списку заданий').waitFor();
    await page.goto(wb);
    await page.locator('.welcome-stage').waitFor();
    assert.equal(await page.locator('.course-bar').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Warpbook OK');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
