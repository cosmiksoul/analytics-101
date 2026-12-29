// Обновление обложек вручную: node tools/render_share.cjs (Playwright с Chromium).
// Сборка сайта использует готовые PNG и не требует браузера.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const course = require('../engine/course.json');

const modules = course.blocks.filter(b => b.ready);
const lessons = modules.flatMap(b => b.topics.flatMap(t => t.pages.filter(p => p.file)));
const rules = new Intl.PluralRules('ru');
const count = (n, one, few, many) => n + ' ' + ({one, few, many})[rules.select(n)];

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: {width: 1200, height: 630} });
    await page.goto(pathToFileURL(path.join(__dirname, 'share-preview.html')).href);
    const save = async name => {
      await page.evaluate(() => document.fonts.ready);
      assert(await page.evaluate(() =>
        [...document.fonts].every(font => font.status === 'loaded') &&
        [...document.images].every(img => img.naturalWidth) && document.querySelector('aside svg') &&
        document.querySelector('main').getBoundingClientRect().right <= document.querySelector('aside').getBoundingClientRect().left
      ), 'Проверьте шрифты, иллюстрацию и ширину текста обложки');
      await page.screenshot({path: path.join(__dirname, '../engine', name)});
      console.log(name);
    };
    await save('share-preview.png');
    await page.locator('footer').evaluate((footer, totals) => {
      footer.replaceChildren(totals[0], document.createElement('i'), totals[1]);
    }, [count(lessons.length, 'урок', 'урока', 'уроков'), count(modules.length, 'модуль', 'модуля', 'модулей')]);
    await save('share-preview-' + lessons.length + '-' + modules.length + '.png');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
