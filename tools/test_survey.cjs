// Включено в test_design.cjs. Даже при проверке Pages отправка всегда перехвачена.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = 'https://cosmiksoul.github.io/analytics-101/';
const endpoint = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-survey';
const site = path.resolve(__dirname, '../site');

async function check(browser, width, mode, moduleKey) {
  const context = await browser.newContext({ viewport: {width, height: 820}, reducedMotion:'reduce', serviceWorkers:'block' });
  const page = await context.newPage();
  const posts = [], errors = [];
  const failFirst = mode === 'month';
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  await context.route('**/*', async route => {
    const req = route.request(), url = req.url();
    if (url === endpoint && req.method() === 'POST') {
      if (req.headers().authorization || req.headers().cookie || req.headers().referer) errors.push('Личные данные запроса');
      posts.push(req.postDataJSON());
      const options = {headers:{'Access-Control-Allow-Origin':new URL(root).origin}};
      if (failFirst && posts.length === 2) return route.fulfill({...options,status:503,json:{ok:false}});
      return route.fulfill({...options,json:posts.length % 2 ? {ticket:'mock',until:1} : {ok:true}});
    }
    if (url.startsWith(root) && req.method() === 'GET') {
      const name = url.slice(root.length).split(/[?#]/)[0];
      const file = path.resolve(site, name);
      if (file.startsWith(site + path.sep)) {
        return route.fulfill({ path:file });
      }
    }
    errors.push(req.method() + ' ' + new URL(url).pathname);
    return route.abort();
  });
  const el = selector => page.locator(selector);
  const choose = (name, value) => el('input[name=' + name + '][value=' + value + ']').check();
  const next = () => el('#pollNext').click();
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow ' + width);
  // В каждом модуле проверяем вход из оглавления и из меню первого урока.
  await page.goto(root + 'course.html#' + moduleKey);
  const mod = el('#m-' + moduleKey);
  const lesson = await mod.locator('.lesson .lt').first().getAttribute('href');
  const invite = '.survey-invite';
  const link = 'a[href="survey.html"]';
  const hiddenKey = 'a101-survey-hidden';
  const awarded = () => page.evaluate(() => JSON.parse(localStorage.getItem('a101-badges-v1'))?.won.includes('survey') ?? false);
  await mod.locator(invite).waitFor();
  assert.equal(await el(invite + ':visible').count(), 1);
  assert.equal(await mod.locator(invite + ' strong').textContent(), 'Помогите улучшить учебник');
  if (width === 320 || width === 1366) {
    const other = await context.newPage();
    await other.goto(root + lesson);
    if (width <= 980) await other.locator('#menuBtn').click();
    const sidebar = other.locator('.side .survey-invite');
    await sidebar.waitFor();
    const close = width === 320 ? sidebar.locator('button') : mod.locator('.survey-dismiss');
    assert.equal(await close.getAttribute('aria-label'), 'Скрыть приглашение к опросу');
    if (width === 320) await close.click();
    else await close.press('Enter');
    await sidebar.waitFor({state:'hidden'});
    await mod.locator(invite).waitFor({state:'hidden'});
    assert.equal(await el(invite + ':not([hidden])').count(), 0);
    assert.equal(page.url(), root + 'course.html#' + moduleKey);
    assert.equal(other.url(), root + lesson);
    await other.close();
    await page.reload();
    assert.equal(await el(invite + ':visible').count(), 0);
    assert.equal(await page.evaluate(k => localStorage.getItem(k),hiddenKey), '1');
    assert.equal(await awarded(), false, 'Скрытие приглашения не считается ответом');
    assert.equal(posts.length,0);
    await page.goto(root + 'personal.html#history');
    assert.equal(await el('#meTabs ' + link).count(),0);
    const afterHistory = el('.me-tools ' + link);
    assert.equal(await afterHistory.innerText(),'Опрос об учебнике');
    await fits();
    await afterHistory.click();
    await el('#surveyForm').waitFor();
    await page.evaluate(k => localStorage.removeItem(k),hiddenKey);
    await page.goto(root + 'course.html#' + moduleKey);
  }
  await mod.locator('.toc-tools + ' + invite + ' > ' + link).click();
  await el('#surveyForm').waitFor();
  await page.goto(root + lesson);
  if (width <= 980) await el('#menuBtn').click();
  const sideInvite = el('.side .module-links + ' + invite);
  await sideInvite.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert((await sideInvite.boundingBox()).height <= 72, 'Перенос текста опроса в меню ' + width);
  await sideInvite.locator(link).click();
  await el('#surveyForm').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await el('course-nav a[href="survey.html"][aria-current="page"]').count(), 2);
  assert.deepEqual(await el('course-nav ' + link).allTextContents(), ['Опрос об учебнике','Опрос об учебнике']);
  if (width === 390) await el('course-nav #theme').click();
  await fits();
  await next();
  assert(await el('#pollError').isVisible());
  await choose('goal','work');
  await el('#obstacle').selectOption('practice');
  await el('#experience').fill('qa@example.org');
  await next();
  assert(await el('#pollError').isVisible());
  await el('#experience').fill('  Нужен пример  ');
  await next();
  await choose('useful','video');
  await choose('useful','trainer');
  await choose('useful','own');
  assert(await el('input[value=group]').isEnabled());
  await el('input[name=useful][value=group]').click();
  await el('#replaceCancel').click();
  await next();
  assert(await el('#pollError').isVisible());
  await el('#idea').fill('<b>задание</b>');
  await fits();
  await next();
  assert.equal(await el('#priorities b').count(),0);
  assert.equal(await el('#priorities input').count(),5);
  await choose('priority','trainer');
  await el('#payment').selectOption('month');
  await el('#price').fill('0');
  await next();
  assert(await el('#pollError').isVisible());
  await el('#price').fill('7,50');
  await fits();
  await el('#pollBack').click();
  const none = mode === 'free';
  if (none) {
    await el('#none').check();
    assert.equal(await el('#formats :checked').count(),0);
    await el('#undoNone').click();
    assert.equal(await el('#formats :checked').count(),3);
    await el('#none').check();
  }
  await next();
  if (none) {
    assert(await el('#last_free').isVisible());
    await el('#pollBack').click();
    assert(await el('#none').isVisible());
    await next();
  } else if (mode === 'unsure') {
    await choose('priority', mode);
    assert(await el('#paymentField').isHidden());
  } else {
    assert.equal(await el('#price').inputValue(), '7,50');
    await el('#payment').selectOption(mode);
    assert.equal(await el('#priceField').isVisible(), mode === 'month');
  }
  if (!none) await next();
  await el('#last_free').selectOption('stopped');
  await el('#last_paid').selectOption('finished');
  await el('#motivator').selectOption('goal');
  await fits();
  assert.equal(posts.length,0);
  await next();
  if (failFirst) {
    await el('#pollError').waitFor();
    assert(await el('#pollDone').isHidden());
    assert.equal(await page.evaluate(k => localStorage.getItem(k),hiddenKey),null);
    assert.equal(await awarded(), false, 'Сбой отправки не должен приносить награду');
    await next();
  }
  await el('#pollDone').waitFor();
  assert.equal(await awarded(), true, 'За принятый ответ полагается награда');
  await fits();
  assert.equal(posts.length, failFirst ? 4 : 2);
  const id = await el('#receipt').innerText();
  assert.match(id,/^[a-f0-9-]{36}$/);
  for (let i=0; i<posts.length; i+=2) {
    assert.deepEqual(posts[i],{id});
    assert.deepEqual(posts[i+1],{id,ticket:'mock',until:1,answers:{
      goal:'work',obstacle:'practice',experience:'Нужен пример',
      useful:none ? [] : ['video','trainer','own'],idea:none ? '' : '<b>задание</b>',
      priority:none || mode === 'unsure' ? null : 'trainer',
      payment:none ? 'no_interest' : mode,monthly_usd:mode === 'month' ? 7.5 : null,
      last_free:'stopped',last_paid:'finished',motivator:'goal'
    }});
  }
  assert(!await page.evaluate(() => JSON.stringify([localStorage,sessionStorage]).includes('Нужен пример')));
  assert.equal(await page.evaluate(k => localStorage.getItem(k),hiddenKey),'1');
  await page.waitForFunction(()=>history.state?.surveyStep===0);
  await page.goBack();
  await page.waitForURL(root+lesson);
  if (width <= 980 && !await el('#side').isVisible()) await el('#menuBtn').click();
  assert(await sideInvite.isHidden());
  await page.goto(root + 'course.html#bi');
  assert.equal(await el(invite + ':visible').count(), 0);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Опрос, ' + width + ' px, ' + mode + ' — OK');
}

async function survey(browser) {
  for (const [width,mode,key] of [[320,'free','da'],[390,'once','bi'],[768,'unsure','de'],
    [1024,'unknown_price','ml'],[1366,'month','ai']]) {
    await check(browser, width, mode, key);
  }
}
module.exports = survey;

// Standalone UI checks use the source files and intercept every request.
async function sourceSurvey(browser) {
  const fs = require('node:fs/promises');
  const source = await fs.readFile(path.join(__dirname, '../engine/survey.html'), 'utf8');
  const script = await fs.readFile(path.join(__dirname, '../engine/survey.js'), 'utf8');
  const css = await fs.readFile(path.join(__dirname, '../engine/design/survey.css'), 'utf8');
  for (const width of [320, 390]) {
    const context = await browser.newContext({viewport:{width,height:820}});
    const page = await context.newPage();
    const posts = [], errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await context.route('**/*', async route => {
      const request = route.request(), url = request.url();
      if (url === endpoint && request.method() === 'POST') {
        const body = request.postDataJSON();
        posts.push(body);
        const headers = {'Access-Control-Allow-Origin':new URL(root).origin};
        if (body.answers && posts.filter(p => p.answers).length === 1)
          return route.fulfill({status:503,headers,json:{ok:false}});
        return route.fulfill({headers,json:body.answers ? {ok:true} : {ticket:'mock',until:1}});
      }
      if (url === root + 'survey.html') return route.fulfill({contentType:'text/html; charset=utf-8',
        body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
          '[hidden]{display:none!important} body{margin:0;padding:12px} *{box-sizing:border-box}' + css +
          '</style><body class="survey">' + source + '<script src="survey.js"></script></body>'});
      if (url === root + 'survey.js') return route.fulfill({contentType:'text/javascript; charset=utf-8',body:script});
      return route.abort();
    });
    const el = s => page.locator(s);
    const choose = (name,value) => el('input[name=' + name + '][value=' + value + ']').check();
    const next = () => el('#pollNext').click();
    const fits = async () => {
      const overflow = await page.evaluate(() => [...document.querySelectorAll('body *')]
        .filter(el => el.getBoundingClientRect().right > innerWidth + 1)
        .map(el => el.tagName + '.' + el.className).slice(0, 12));
      assert.deepEqual(overflow, []);
    };
    await page.goto(root + 'survey.html');
    await choose('goal','work');
    await el('#obstacle').selectOption('practice');
    await el('#experience').fill('Нужен пример');
    await next();
    await choose('useful','video');
    await choose('useful','trainer');
    await choose('useful','progress');
    await el('input[name=useful][value=own]').click();
    assert(await el('#replaceField').isVisible());
    await el('#replaceOptions button').first().click();
    await el('#idea').fill('Своя идея');
    await el('#none').check();
    await el('#undoNone').click();
    assert.equal(await el('#formats :checked').count(),3);
    await el('#none').check();
    await fits();
    await next();
    assert(await el('#last_free').isVisible());
    await page.goBack();
    assert(await el('#none').isVisible());
    await page.goForward();
    await el('#last_free').selectOption('never');
    await el('#last_paid').selectOption('finished');
    await el('#motivator').selectOption('money');
    await el('#last_paid').selectOption('never');
    assert(await el('#motivatorField').isHidden());
    await el('#last_free').selectOption('skip');
    assert(await el('#motivatorField').isVisible());
    assert(await el('#motivator option[value=money]').isDisabled());
    await el('#last_free').selectOption('never');
    assert(!page.url().includes('пример'));
    await next();
    await el('#pollError').waitFor();
    await next();
    await el('#pollDone').waitFor();
    const data = posts.filter(p => p.answers);
    assert.equal(data.length,2);
    assert.deepEqual(data[0],data[1]);
    assert.equal(data[0].answers.payment,'no_interest');
    assert.equal(data[0].answers.priority,null);
    assert.equal(data[0].answers.monthly_usd,null);
    assert.deepEqual(data[0].answers.useful,[]);
    assert.equal(data[0].answers.motivator,'not_applicable');
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('Исходная анкета, ' + width + ' px — OK');
  }
}
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  try { await survey(browser); await sourceSurvey(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
