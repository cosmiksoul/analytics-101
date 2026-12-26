// После сборки site/: node tools/render_lesson_cards.cjs [da-3-2 ...]
// Нужны Playwright и Chromium только для обновления картинок.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const course = require('../engine/course.json');

const root = path.resolve(__dirname, '..');
const site = path.join(root, 'site');
const output = path.join(root, 'engine', 'lesson-cards');
const indexFile = path.join(output, 'index.json');
const cards = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
const styles = fs.readFileSync(path.join(__dirname, 'lesson-card.css'), 'utf8');
const steps = require('./lesson-steps.json'); // Нумерация с единицы, как в плеере.
const requested = process.argv.slice(2);
const lessons = course.blocks.filter(b => b.ready).flatMap(b =>
  b.topics.flatMap(t => t.pages.filter(p => p.file).map(p => ({
    id: p.id, file: p.file, num: p.num, title: p.title, chapter: t.name, step: steps[p.id]
  }))));
const queue = lessons.filter(p => !requested.length || requested.includes(p.id));
assert(!requested.length || queue.length === new Set(requested).size, 'Неизвестный урок');
fs.mkdirSync(output, {recursive: true});

async function compose(lesson) {
  const $ = sel => document.querySelector(sel);
  const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const scene = $('#scene');
  const card = document.createElement('div');
  card.id = 'lesson-card';
  card.innerHTML = `<div class="copy">
    <div class="identity"><img width="46" height="43" src="design/logo.svg" alt="">Аналитика 101</div>
    <div class="heading"><div class="module"></div><div class="subject"></div></div>
    <div class="number"><b></b><i></i><span></span></div>
  </div><div class="article art"></div>`;
  card.querySelector('.module').textContent = $('.lesson-overline a').textContent;
  const title = card.querySelector('.subject');
  // Однобуквенные предлоги и союзы остаются со следующим словом, частица «ли» с предыдущим.
  const bind = text => text.replace(/(^|\s)([аивксоуя])\s+/giu, '$1$2\u00a0')
    .replace(/\s+ли(?=\s|[.,?!]|$)/giu, '\u00a0ли');
  title.textContent = bind(lesson.title);
  card.querySelector('.number b').textContent = 'Урок ' + lesson.num;
  card.querySelector('.number span').textContent = bind(lesson.chapter);
  card.querySelector('.art').append(scene);
  document.body.append(card);
  await card.querySelector('img').decode();
  await document.fonts.ready;
  await frames();

  const copy = card.querySelector('.copy');
  const heading = card.querySelector('.heading');
  const fit = () => copy.scrollHeight <= copy.clientHeight && heading.offsetHeight <= 372 &&
    title.scrollWidth <= title.clientWidth && copy.scrollWidth <= copy.clientWidth;
  for (let size = lesson.title.length < 14 ? 80 : 65; size >= 36; size--) {
    title.style.fontSize = size + 'px';
    if (fit()) break;
  }
  if (!fit()) throw Error('Текст не помещается');
  const buttons = scene.querySelectorAll('.sc-sg');
  const step = lesson.step || Math.ceil(buttons.length * .6);
  const button = scene.querySelector('.sc-sg[data-s="' + (step - 1) + '"]');
  if (!button) throw Error('Недоступен шаг ' + step);
  button.click();
  await frames();
  if (!button.classList.contains('now') || !scene.classList.contains('sc-done')) throw Error('Шаг не закончен');
  await document.fonts.ready;
  await frames();
  const art = $('#sc-html');
  if (!art.childElementCount || !art.clientWidth || !art.clientHeight) throw Error('Нет рисунка');
  return {step, size: title.style.fontSize, overflow: Math.max(art.scrollWidth - art.clientWidth, art.scrollHeight - art.clientHeight),
    module: card.querySelector('.module').textContent, caption: $('#sc-title').textContent};
}

async function worker(browser) {
  const page = await browser.newPage({ viewport: {width: 1200, height: 630},
    reducedMotion: 'reduce', colorScheme: 'light', locale: 'ru-RU' });
  await page.route(/^https?:/, route => route.abort());
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  while (queue.length) {
    const lesson = queue.shift();
    errors.length = 0;
    try {
      await page.goto(pathToFileURL(path.join(site, lesson.file + '.html')).href);
      await page.addStyleTag({ content: styles });
      const result = await page.evaluate(compose, lesson);
      const png = await page.screenshot({clip:{x:0,y:0,width:1200,height:630}});
      assert.deepEqual(errors, []);
      assert(result.caption && result.module, 'Нет подписи к кадру');
      assert(result.overflow <= 1, 'Схема выходит за границы');
      fs.writeFileSync(path.join(output, lesson.id + '.png'), png);
      cards[lesson.id] = {module: result.module, num: lesson.num, title: lesson.title,
        chapter: lesson.chapter, step: result.step, caption: result.caption};
      console.log(lesson.id, result.step, result.size, result.overflow, result.caption);
    } catch (e) {
      console.error(lesson.id, 'ERROR', e.message);
      process.exitCode = 1;
    }
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try { await Promise.all(Array.from({length: Math.min(3, queue.length)}, () => worker(browser))); }
  finally { await browser.close(); }

  const rows = lessons.filter(p => cards[p.id]).map(p => '  "' + p.id + '": ' + JSON.stringify(cards[p.id]));
  fs.writeFileSync(indexFile, '{\n' + rows.join(',\n') + '\n}\n');
})().catch(err => { console.error(err); process.exitCode = 1; });
