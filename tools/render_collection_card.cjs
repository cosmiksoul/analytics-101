// После сборки site/ запустите node tools/render_collection_card.cjs.
// A101_SITE задаёт другой каталог сборки. Нужны Playwright и Chromium.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const site = path.resolve(process.env.A101_SITE || path.join(root, 'site'));
const output = path.join(root, 'engine/design/collection-preview.png');
const viewport = {width:1200, height:630};

const styles = `
#collection-card {
  position:fixed; inset:0; z-index:9999; width:1200px; height:630px; overflow:hidden;
  color:#14203d; background:white;
  font-family:"Onest Variable",sans-serif; letter-spacing:-.045em;
}
#collection-card .identity {
  position:absolute; left:54px; top:54px; display:flex; align-items:center;
  gap:14px; font-size:36px; line-height:1.1; font-weight:645; letter-spacing:-.045em;
}
#collection-card .copy {
  position:absolute; left:56px; top:130px; width:544px; height:432px;
  display:flex; flex-direction:column; justify-content:center;
}
#collection-card .subject {font-size:94px; font-weight:710; line-height:1.01; letter-spacing:-.055em}
#collection-card .caption {margin-top:30px; font-size:31px; font-weight:590; line-height:1.2; letter-spacing:-.032em; color:#234bd0}
#collection-card .art {position:absolute; left:880px; top:315px}
#collection-card .art svg {
  position:absolute; left:0; top:0; max-width:none; transform:translate(-50%,-50%); overflow:visible
}
#collection-card .art .medal-art {
  width:230px; height:auto;
  filter:drop-shadow(0 5px 2px #1a28432a) drop-shadow(0 14px 12px #20377724);
}
#collection-card .art .medal-art text {font-family:"Onest Variable",sans-serif}
#collection-card .art .left svg {left:-157px; top:-98px; transform:translate(-50%,-50%) rotate(-22deg)}
#collection-card .art .right svg {left:157px; top:-98px; transform:translate(-50%,-50%) rotate(22deg)}
#collection-card .art .front svg {top:75px; width:310px}
`;

async function compose() {
  const {collect,medal} = window.CourseBadges;
  const {items} = collect();
  // Для всех ссылок на профиль используется одна иллюстрация из каталога.
  const art = id => medal(items.find(b=>b.id===id),true);
  const rings = Array.from({length:18}, (_,i) =>
    `<ellipse rx="293" ry="215" transform="rotate(${i*10})"/>`).join('');
  const glints = [[-80,-216,1.3],[65,-204,.9],[192,167,1.2],[-190,158,.85]].map(
    ([x,y,k]) => `<path transform="translate(${x} ${y}) scale(${k})" fill="#ffb02d"
      d="M0-19Q2-2 15 0Q2 2 0 19Q-2 2-15 0Q-2-2 0-19"/>`).join('');
  const card = document.createElement('div');
  card.id = 'collection-card';
  card.innerHTML = `<div class="identity"><img width="48" height="45" src="design/logo.svg" alt="">Аналитика 101</div>
    <div class="copy">
      <div class="subject">Коллекция<br>наград</div>
      <div class="caption">За уроки, практику и серии занятий</div>
    </div>
    <div class="art"><svg viewBox="-300 -300 600 600" width="548" height="548">
      <circle r="293" fill="#e3edff"/>
      <g fill="none" stroke="#234bd0" stroke-width="1.25" opacity=".14">${rings}</g>${glints}</svg>
      <div class="left">${art('module-bi')}</div>
      <div class="right">${art('module-de')}</div>
      <div class="front">${art('module-da')}</div>
    </div>`;
  document.body.append(card);
  await card.querySelector('img').decode();
  await document.fonts.ready;
  if (!document.fonts.check('710 94px "Onest Variable"','Аналитика 101')) throw Error('Нет шрифта Onest');
  const copy = card.querySelector('.copy');
  if (copy.scrollHeight>copy.clientHeight || copy.scrollWidth>copy.clientWidth)
    throw Error('Текст не помещается на карточке');
  const medals = card.querySelectorAll('.medal-art');
  if (medals.length!==3) throw Error('Не хватает медалей');
  for(const svg of medals) {
    const rect = svg.getBoundingClientRect();
    if (!rect.height || rect.top<0 || rect.bottom>630 || rect.left<0 || rect.right>1200)
      throw Error('Медаль выходит за границы карточки');
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce',colorScheme:'light',locale:'ru-RU'});
    await page.route(/^https?:/, r=>r.abort());
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.join(site,'personal.html')).href);
    await page.addStyleTag({content:styles});
    await page.evaluate(compose);
    const png = await page.screenshot({clip:{x:0,y:0,...viewport}});
    assert.deepEqual(errors,[]);
    assert.equal(png.readUInt32BE(16),viewport.width);
    assert.equal(png.readUInt32BE(20),viewport.height);
    fs.writeFileSync(output,png);
    console.log(output, png.length, 'байт');
  } finally {await browser.close();}
})().catch(err=>{console.error(err); process.exitCode=1;});
