// Сначала соберите сайт. Для частичной проверки: node tools/test_engine_layout.cjs da-3-2 ml-1-1
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '../site');
const input = process.argv.slice(2);
const course = require('../engine/course.json');
const lessons = course.blocks.flatMap(b => b.topics.flatMap(t => t.pages))
  .filter(p=>p.file && (!input.length || input.includes(p.id)));
const widths = [320,360,390,580,768,865,940,1366];
const errors = [], report = [];
let done = 0;
const site = pathToFileURL(root + path.sep).href;

async function measure() {
  const frame = () => new Promise(resolve=>requestAnimationFrame(resolve));
  await frame();
  await frame(); // ResizeObserver обновляет размеры после раскладки и загрузки шрифтов
  const all = selector=>[...document.querySelectorAll(selector)];
  const $ = selector=>document.querySelector(selector);
  const rect = el=>el.getBoundingClientRect();
  const shown = el=>el && el.checkVisibility() && el.offsetWidth && el.offsetHeight;
  const overlaps = (a,b) => shown(a) && shown(b) &&
    rect(a).right > rect(b).left + 1 && rect(b).right > rect(a).left + 1 &&
    rect(a).bottom > rect(b).top + 1 && rect(b).bottom > rect(a).top + 1;
  const clipped = (parent,el)=>shown(el) && (rect(el).left < rect(parent).left-1 || rect(el).right > rect(parent).right+1);
  const issues = new Set();
  const oversized = el=>el.scrollWidth>el.clientWidth+1;
  const stage = $('#sc-stage'), hud = $('.sc-hud'), info = $('.sc-info');
  const outputs = all('.out pre').filter(shown), formulas = all('.formula').filter(shown);
  if (oversized(document.documentElement)) issues.add('page');
  if (formulas.some(oversized)) issues.add('formula');
  if (outputs.some(el=>el.scrollHeight>el.clientHeight+1)) issues.add('output height');
  if (outputs.some(el=>oversized(el) && (el.tabIndex<0 || !el.parentNode.classList.contains('wide-table')))) issues.add('wide output');
  if (all('pre.code, .out pre').some(el=>getComputedStyle(el).fontVariantLigatures!=='none')) issues.add('ligatures');
  if (outputs.some(el=>/\n[ -]*-+\+-+/.test(el.textContent) && getComputedStyle(el).whiteSpace!=='pre')) issues.add('SQL table');
  if (!$('link[rel="icon"]') || !$('meta[property="og:image"]') || !$('meta[property="og:title"]') ||
      !$('.page-end .next[href]')) issues.add('metadata or next');
  const {course,page,route} = window.A101;
  const pages = course.topics.flatMap(t=>t.pages);
  const position = pages.findIndex(p=>p.id === page.id);
  const visible = p=>!route.core || !p.optional;
  const prev = pages.slice(0,position).reverse().find(visible);
  const next = pages.slice(position+1).find(visible);
  if (position<0 || (prev && $('.page-end .prev')?.getAttribute('href')!==prev.file+'.html') ||
      (next && $('.page-end .next')?.getAttribute('href')!==next.file+'.html')) issues.add('navigation');
  if (!stage) issues.add('scene');
  else {
    const buttons = all('.sc-sg');
    if (!buttons.length) issues.add('missing steps');
    const check = () => {
      if (overlaps(hud,info)) issues.add('HUD/info');
      if (clipped(stage,hud) || (shown(hud) && oversized(hud))) issues.add('HUD width');
      if (all('.sc-hud .hb').some(b=>shown(b) && (oversized(b) || clipped(stage,b)))) issues.add('counter');
      if (clipped(stage,$('.sc-player')) || clipped(stage,info)) issues.add('stage');
      if (clipped($('.sc-panel'),$('.sc-nav')) || oversized($('.sc-panel'))) issues.add('panel');
      const close = $('.sc-close');
      if (overlaps(close,hud) || overlaps(close,info)) issues.add('close/HUD');
      if (shown(hud)) {
        const area = $('#sc-html');
        if (rect(hud).bottom > rect(area).top + parseFloat(getComputedStyle(area).paddingTop) + 1) issues.add('HUD inset');
        if (rect($('.sc-foot')).top < rect(area).bottom - parseFloat(getComputedStyle(area).paddingBottom) - 1) issues.add('legend inset');
        if (all('.sc-hud .hb').some(b=>!shown(b))) issues.add('hidden counter');
        if (all('.fs-call').some(label=>overlaps(label,hud))) issues.add('HUD/callout');
        if (all('.sc-hud .hb b').some(b=>b.offsetHeight > 1.5*parseFloat(getComputedStyle(b).lineHeight))) issues.add('split counter');
      }
    };

    const callouts = !!$('.fs-calls');
    const steps = shown(hud) && (callouts || [320,1366].includes(innerWidth)) ? buttons : buttons.slice(0,1);
    for(const button of steps) {
      button.click();
      await frame();
      if (shown(hud)) await frame();
      check();
    }
    // В этих двух промежутках часть ширины отнимает кнопка выхода из полноэкранного режима.
    if (shown(hud) && [320,580,865,1366].includes(innerWidth)) {
      $('#sc-fs').click();
      for (const button of buttons) {
        button.click();
        await frame();
        await frame();
        check();
      }
      $('#sc-close').click();
      await frame();
    }
  }
  return {width:innerWidth,issues:[...issues],formulas:formulas.length,outputs:outputs.length,
    wide:outputs.filter(oversized).length,hud:shown(hud)?hud.childElementCount:0};
}

async function worker(browser,queue) {
  const page = await browser.newPage({reducedMotion:'reduce',locale:'ru-RU',viewport:{width:320,height:820}});
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>errors.push([page.url(),err.message]));
  await page.route('**/*',r=>r.request().url().startsWith(site) && r.request().method()==='GET' ? r.continue() : r.abort());
  while(queue.length) {
    const {id,file} = queue.shift();
    await page.goto(new URL(file+'.html',site).href);
    await page.evaluate(async () => {
      for (const el of document.querySelectorAll('details:has(.out, .formula)')) el.open = true;
      await document.fonts.ready;
    });
    for (const width of widths) {
      await page.setViewportSize({width,height:820});
      report.push({id,...await page.evaluate(measure)});
    }
    if (++done % 50===0) console.log(done,'lessons checked');
  }
  await page.close();
}


// Модель урока меняется только в памяти тестового браузера.
async function testTitles(browser) {
  const sample = lessons.find(p=>p.id==='da-1-2');
  if (!sample) return;
  const page = await browser.newPage({reducedMotion:'reduce',viewport:{width:1366,height:820}});
  await page.route('**/*',r=>r.request().url().startsWith(site) && r.request().method()==='GET' ? r.continue() : r.abort());
  await page.addInitScript(()=>{
    let data;
    Object.defineProperty(window,'PAGE',{
      configurable:true,
      get:()=>data,
      set:value=>{
        data = value;
        const {steps,hud} = data.scene;
        steps[0].title = 'σ&nbsp;и&#160;β <em>текст</em>';
        steps[1].title = 'μ&#xa0;и&nbsp;λ';
        hud[0].label = 'σ и β';
      }
    });
  });
  await page.goto(new URL(sample.file+'.html',site).href);
  assert.deepEqual(await page.evaluate(()=>{
    const title = document.querySelector('#sc-title');
    const label = document.querySelector('.hb span');
    const next = document.querySelector('#sc-nt').textContent;
    return [title.textContent,title.childElementCount,next,document.querySelector('#sc-i4').textContent,
      label.innerText,getComputedStyle(label).textTransform];
  }),['σ\u00a0и\u00a0β <em>текст</em>',0,'μ\u00a0и\u00a0λ','σ\u00a0и\u00a0β <em>текст</em>','σ и β','none']);
  await page.close();
}

(async()=>{
  assert.ok(lessons.length);
  assert.ok(input.every(id=>lessons.some(p=>p.id===id)), 'Неизвестный урок');
  const browser = await chromium.launch();
  try {
    await testTitles(browser);
    const queue = [...lessons];
    await Promise.all([worker(browser,queue),worker(browser,queue)]);
  } finally { await browser.close(); }
  if (process.env.A101_LAYOUT_REPORT) fs.writeFileSync(process.env.A101_LAYOUT_REPORT,JSON.stringify({errors,report}));
  const failed = report.filter(r=>r.issues.length);
  console.log(lessons.length,'lessons,',report.length,'viewports,',failed.length,'failures');
  for(const key of new Set(failed.flatMap(r=>r.issues))) {
    const ids = [...new Set(failed.filter(r=>r.issues.includes(key)).map(r=>r.id))];
    console.log(key,ids.length,ids.slice(0,8).join(' '));
  }
  assert.equal(report.length,lessons.length*widths.length);
  assert.deepEqual(errors.slice(0,5),[]);
  assert.equal(failed.length,0);
})().catch(err=>{console.error(err);process.exitCode=1;});
