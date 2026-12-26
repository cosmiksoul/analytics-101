// Включено в test_design.cjs. Даже при проверке Pages отправка всегда перехвачена.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = 'https://cosmiksoul.github.io/analytics-101/';
const endpoint = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-survey';
const site = path.resolve(__dirname, '../site');

async function check(browser, width, mode, moduleKey) {
  const page = await browser.newPage({ viewport: {width, height: 820}, reducedMotion:'reduce', serviceWorkers:'block' });
  const posts = [], errors = [];
  const live = process.env.A101_TEST_URL;
  const failFirst = mode === 'month';
  page.setDefaultTimeout(live ? 20000 : 6000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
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
        return live ? route.continue({url:new URL(name,live).href}) : route.fulfill({ path:file });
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
  const invite = '.survey-invite[href="survey.html"]';
  assert.equal(await el(invite + ':visible').count(), 1);
  await mod.locator('.toc-tools + ' + invite).click();
  await el('#surveyForm').waitFor();
  await page.goto(root + lesson);
  if (width <= 980) await el('#menuBtn').click();
  const sideInvite = el('.side .module-links + ' + invite);
  await sideInvite.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert((await sideInvite.boundingBox()).height <= 72, 'Перенос текста опроса в меню ' + width);
  await sideInvite.click();
  await el('#surveyForm').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await el('course-nav a[href="survey.html"][aria-current="page"]').count(), 2);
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
  assert(await el('input[value=group]').isDisabled());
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
  }
  await next();
  if (none || mode === 'unsure') {
    await choose('priority', mode);
    assert(await el('#paymentField').isHidden());
  } else {
    assert.equal(await el('#price').inputValue(), '7,50');
    await el('#payment').selectOption(mode);
    assert.equal(await el('#priceField').isVisible(), mode === 'month');
  }
  await next();
  await el('#last_free').selectOption('stopped');
  await el('#last_paid').selectOption('finished');
  await el('#motivator').selectOption('goal');
  await fits();
  assert.equal(posts.length,0);
  await next();
  if (failFirst) {
    await el('#pollError').waitFor();
    assert(await el('#pollDone').isHidden());
    await next();
  }
  await el('#pollDone').waitFor();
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
      payment:mode,monthly_usd:mode === 'month' ? 7.5 : null,
      last_free:'stopped',last_paid:'finished',motivator:'goal'
    }});
  }
  assert(!await page.evaluate(() => JSON.stringify([localStorage,sessionStorage]).includes('Нужен пример')));
  assert.deepEqual(errors,[]);
  await page.context().close();
  console.log('Опрос, ' + width + ' px, ' + mode + ' — OK');
}

async function survey(browser) {
  for (const [width,mode,key] of [[320,'free','da'],[390,'once','bi'],[768,'unsure','de'],
    [1024,'unknown_price','ml'],[1366,'month','ai']]) {
    await check(browser, width, mode, key);
  }
}
module.exports = survey;
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  try { await survey(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
