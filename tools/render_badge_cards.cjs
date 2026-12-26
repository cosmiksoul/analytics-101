// После сборки site/ запустите node tools/render_badge_cards.cjs [module-da ...].
// A101_SITE задаёт другой каталог сборки. Нужны Playwright и Chromium.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const site = path.resolve(process.env.A101_SITE || path.join(root, 'site'));
const output = path.join(root, 'engine/design/badge-cards');
const selected = new Set(process.argv.slice(2));
const viewport = {width:1200, height:630};

const styles = `
#award-card {
  position:fixed; inset:0; z-index:9999; width:1200px; height:630px; overflow:hidden;
  color:#14203d; background:white;
  font-family:"Onest Variable",sans-serif; letter-spacing:-.045em;
}
#award-card .identity {
  position:absolute; left:54px; top:54px; display:flex; align-items:center;
  gap:14px; font-size:36px; line-height:1.1; font-weight:645; letter-spacing:-.045em;
}
#award-card .copy {
  position:absolute; left:56px; top:128px; width:558px; height:406px;
  display:flex; flex-direction:column; justify-content:center;
}
#award-card .caption {font-size:32px; font-weight:620; line-height:1.16; letter-spacing:-.03em; color:var(--tone)}
#award-card .title {margin-top:16px; font-weight:700; line-height:1.07; text-wrap:balance; letter-spacing:-.044em}
#award-card .art {position:absolute; left:912px; top:315px; color:var(--tone)}
#award-card .art>svg {position:absolute; left:0; top:0; max-width:none; transform:translate(-50%,-50%); overflow:visible}
#award-card .art .medal-art {
  width:435px; height:auto; transform:translate(-50%,-50%) rotate(-6deg);
  filter:drop-shadow(0 5px 2px #1a28432a) drop-shadow(0 17px 13px #20377720);
}
#award-card .art .medal-art text {font-family:"Onest Variable",sans-serif}
#award-card .art.module .medal-art {width:412px}
`;

async function prepare() {
  const {items} = window.CourseBadges.collect();
  const {names,medal} = window.CourseBadges;
  const labels = {
    module:'Медаль за модуль', path:'Учебный маршрут', practice:'Награда за практику',
    explore:'Знакомство с учебником', streak:'Серия занятий'
  };
  // Гильошированная розетка, как на бумажной наградной грамоте.
  const rings = Array.from({length:18}, (_,i) =>
    `<ellipse rx="293" ry="215" transform="rotate(${i*10})"/>`).join('');
  const glints = [[-191,-152,1.3],[145,-207,.9],[193,142,1.2],[-190,172,.75]].map(
    ([x,y,k]) => `<path transform="translate(${x} ${y}) scale(${k})" fill="#ffb02d"
      d="M0-19Q2-2 15 0Q2 2 0 19Q-2 2-15 0Q-2-2 0-19"/>`).join('');
  const card = document.createElement('div');
  card.id = 'award-card';
  card.innerHTML = `<div class="identity"><img width="48" height="45" src="design/logo.svg" alt="">Аналитика 101</div>
    <div class="copy"><div class="caption"></div><div class="title"></div></div>
    <div class="art"><svg viewBox="-300 -300 600 600" width="536" height="536">
      <circle r="293" fill="var(--paper)"/>
      <g fill="none" stroke="currentColor" stroke-width="1.25" opacity=".14">${rings}</g>${glints}</svg></div>`;
  document.body.append(card);
  await card.querySelector('img').decode();
  await document.fonts.ready;
  if (!document.fonts.check('715 72px "Onest Variable"', 'Аналитика 101')) throw Error('Нет шрифта Onest');
  return items.map(b => ({
    id:b.id, title:b.title, group:b.group, tone:b.tone, art:medal(b,true),
    label:b.group==='chapter' ? names[b.mod]+' · Глава '+Number(b.number) : labels[b.group]
  }));
}

function compose(b) {
  const palette = {
    da:['#234bd0','#e3edff'], bi:['#bf441e','#ffebde'], de:['#00766d','#d5f7ef'],
    ml:['#6d36bb','#f0e5ff'], ai:['#006da5','#ddf3ff'], team:['#b11959','#ffe4f0']
  };
  const card = document.getElementById('award-card');
  const [ink,paper] = palette[b.tone];
  card.style.setProperty('--tone',ink);
  card.style.setProperty('--paper',paper);
  const art = card.querySelector('.art');
  art.className = 'art '+b.group;
  art.querySelector('.medal-art')?.remove();
  art.insertAdjacentHTML('beforeend',b.art);
  const copy = card.querySelector('.copy');
  const title = copy.querySelector('.title');
  title.textContent = b.title.replace(/(^|\s)([аивксоуя])\s+/giu, '$1$2\u00a0');
  copy.querySelector('.caption').textContent = b.label;
  const box = art.querySelector('.medal-art').getBoundingClientRect();
  if (!box.height || box.left<copy.getBoundingClientRect().right || box.right>1200 || box.top<0 || box.bottom>630)
    throw Error('Медаль выходит за границы карточки');
  for(let size=b.title.length<16 ? 78 : 74; size>=40; size--) {
    title.style.fontSize = size+'px';
    if (size>52 && title.offsetHeight>size*3.4) continue;
    if (title.offsetHeight<=300 && copy.scrollWidth<=copy.clientWidth && copy.scrollHeight<=copy.clientHeight) return size;
  }
  throw Error('Заголовок не помещается на карточке');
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
    const cards = await page.evaluate(prepare);
    assert.ok(cards.length && new Set(cards.map(b=>b.id)).size===cards.length, 'Проверьте каталог наград');
    const queue = cards.filter(b=>!selected.size || selected.has(b.id));
    if(selected.size) assert.equal(queue.length,selected.size,'Неизвестная награда');
    fs.mkdirSync(output,{recursive:true});
    let bytes=0, minSize=Infinity;
    for(const b of queue) {
      assert.ok(/^[a-z0-9-]+$/.test(b.id) && b.title && b.label, b.id);
      const size = await page.evaluate(compose,b).catch(e=>{throw Error(b.id+': '+e.message);});
      const png = await page.screenshot({clip:{x:0,y:0,...viewport}});
      assert.deepEqual(errors,[]);
      assert.equal(png.readUInt32BE(16),viewport.width);
      assert.equal(png.readUInt32BE(20),viewport.height);
      fs.writeFileSync(path.join(output,b.id+'.png'),png);
      bytes+=png.length;
      minSize=Math.min(minSize,size);
    }
    console.log(queue.length,'карточек,',(bytes/1048576).toFixed(1),'МБ, минимальный кегль',minSize,'px');
  } finally {await browser.close();}
})().catch(err=>{console.error(err); process.exitCode=1;});
