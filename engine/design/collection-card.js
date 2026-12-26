// Общий SVG для предпросмотра в кабинете и для растровой обложки.
// avatarSvg — готовый рисунок из CourseAvatars.icon, не поле из профиля.
const ink='#14203d', blue='#3353eb', gold='#ffbe42', edge='#8d501c';
const escape = s => s.replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'
})[c]);

// Ширины знаков Onest 670 в сотых долях кегля. Для переносимости в resvg
// определяем размер и переносы до рендеринга, без canvas и textLength.
const widths = {};
function register(chars, values) {
  [...chars].forEach((ch,i)=>{ widths[ch]=values[i]/100; });
}
register('АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
  [71,68,67,58,73,62,94,65,75,75,67,70,90,74,77,74,65,72,59,64,87,66,74,68,99,101,75,89,66,72,101,70]);
register('абвгдежзийклмнопрстуфхцчшщъыьэюя',
  [57,60,56,45,62,58,80,53,61,61,56,57,72,59,60,59,62,56,50,57,77,56,61,54,83,85,59,74,54,56,81,57]);
register('ABCDEFGHIJKLMNOPQRSTUVWXYZ',[71,67,71,73,62,60,73,74,29,58,67,59,90,76,77,65,77,69,66,59,74,71,100,66,68,62]);
register('abcdefghijklmnopqrstuvwxyz',[57,62,56,62,58,38,62,60,25,27,56,25,85,60,60,62,62,39,51,37,58,56,86,56,61,51]);
register('0123456789-_ Ёё',[66,39,56,61,64,62,62,51,62,62,46,45,28,62,58]);
const width = s => [...s].reduce((n,c)=>n+(widths[c] || 1.1),0);

function heading(name) {
  if (!name) return ['Коллекция','наград'];
  if (width(name)<10) return [name];
  let rows=[name], longest=width(name);
  for(const m of name.matchAll(/[ _-]/g)){
    const cut=m.index+1;
    const pair=[name.slice(0,cut).trim(),name.slice(cut).trim()];
    const length=Math.max(...pair.map(width));
    if (length<longest && length<width(name)*.8) {
      rows=pair;
      longest=length;
    }
  }
  // Очень длинное слитное имя разбиваем без добавления дефиса к нику.
  if (rows.length===1 && longest>14) {
    const chars=[...name];
    for(let i=1;i<chars.length;i++){
      const pair=[chars.slice(0,i).join(''),chars.slice(i).join('')];
      const length=Math.max(...pair.map(width));
      if (length<longest) {rows=pair; longest=length;}
    }
  }
  return rows;
}

const logo=`<g transform="translate(54 54) scale(1.15)" fill="${blue}">
  <path d="M1 8.5c7.5.4 13 3.2 18.7 8v20C14 32 7 29.5 1 29Z"/>
  <path d="M22.1 16.5Q30 9 41 8.5V29c-6 .4-13.6 3.4-18.9 7.5Z"/>
  <path d="M6.3 2.5c5.5 1.1 10.1 4.3 13.4 8.7v2.2Q13 8 6.3 6.9Z" opacity=".55"/>
  <path d="M22.1 11.2Q27 4.3 35.6 2.5V7c-5.3 1-10.2 3.8-13.5 6.6Z" fill="#ff6944"/>
</g>`;

const star = (x,y,k) => `<path transform="translate(${x} ${y}) scale(${k})"
  d="M0-24 7-8 25-6 12 6 16 24 0 15-16 24-12 6-25-6-7-8Z"
  fill="${gold}" stroke="${edge}" stroke-width="3"/>`;
const trophy = `<circle r="50" fill="${blue}"/>
  <g fill="${gold}" stroke="${ink}" stroke-width="2.5">
    <path d="M-19-20H-33Q-33 1-12 4M19-20H33Q33 1 12 4" fill="none" stroke="${gold}" stroke-width="5"/>
    <path d="M-20-26H20C20-5 15 8 4 11V20H12L16 26H-16L-12 20H-4V11Q-20 8-20-26Z"/>
    <path d="M-17 26H17V32H-17Z" fill="#fff3c2"/>
  </g>${star(0,-10,.38)}`;
const sprig = `<g fill="${gold}" stroke="${edge}" stroke-width="3.5">
  <path d="M-104 173Q-226 144-237 12" fill="none" stroke-width="7"/>
  <path d="M-235 45Q-264 8-239-33Q-216 3-235 45Z"/>
  <path d="M-219 95Q-263 78-265 34Q-222 49-219 95Z"/>
  <path d="M-215 102Q-230 64-208 36Q-188 72-215 102Z"/>
  <path d="M-182 142Q-225 140-245 99Q-193 100-182 142Z"/>
  <path d="M-181 143Q-208 123-196 84Q-165 109-181 143Z"/>
  <path d="M-117 174Q-164 191-199 157Q-145 145-117 174Z"/>
</g>`;

function medallion(avatar) {
  const rings = Array.from({length:18},(_,i)=>
    `<ellipse rx="273" ry="206" transform="rotate(${i*10})"/>`).join('');
  const face = avatar ? avatar.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'') : trophy;
  return `<g transform="translate(885 304)" stroke-linejoin="round" stroke-linecap="round">
    <circle r="273" fill="#edf3ff"/>
    <g fill="none" stroke="#264cd9" stroke-width="1.25" opacity=".13">${rings}</g>
    <path d="M-111 136L-161 267L-91 249L-56 290L0 167L56 290L91 249L161 267L111 136Z"
      fill="${blue}" stroke="#162d91" stroke-width="6"/>
    <path d="M-85 170L-114 244M85 170L114 244" fill="none" stroke="#809eff" stroke-width="10"/>
    <circle cy="7" r="200" fill="${edge}"/>
    <circle r="198" fill="${gold}" stroke="${edge}" stroke-width="5"/>
    <path d="M-184 0A184 184 0 0 1 0-184" fill="none" stroke="#fff0b4" stroke-width="10"/>
    <circle r="176" fill="white" stroke="${ink}" stroke-width="4"/>
    <g transform="scale(3.38)${avatar?' translate(-50 -50)':''}">${face}</g>
    ${sprig}<g transform="scale(-1 1)">${sprig}</g>
    ${star(-69,-217,.79)}${star(0,-235,1.14)}${star(69,-217,.79)}
  </g>`;
}

export function collectionCard({nickname='', avatarSvg='', count=0, total=103}) {
  const name=[...String(nickname||'').trim().replace(/\s+/g,' ')].slice(0,24).join('');
  const n=Number.isSafeInteger(total) && total>0 ? total : 103;
  const won=Number.isSafeInteger(count) ? Math.min(n,Math.max(0,count)) : 0;
  const rows=heading(name);
  const size=Math.min(rows.length>1 ? 76 : 88,Math.floor(539 / Math.max(...rows.map(width))));
  const text=(x,y,px,str,color=ink,spacing=-.04)=>
    `<text x="${x}" y="${y}" font-size="${px}" letter-spacing="${(px*spacing).toFixed(2)}" fill="${color}">${escape(str)}</text>`;
  const y=name ? 211 : 241;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Onest" font-weight="670">
    <rect width="1200" height="630" fill="white"/>
    ${logo}${text(116,89,36,'Аналитика 101')}
    ${rows.map((row,i)=>text(54,Math.round(y+size*(.35+i-(rows.length-1)/2)),size,row)).join('')}
    ${name ? text(57,364,34,'Собрано наград','#475876',-.025) : ''}
    ${text(52,494,144,String(won),blue,-.055)}
    ${text(Math.round(74+width(String(won))*138),494,68,'из '+n,ink)}
    <rect x="57" y="533" width="514" height="18" rx="9" fill="#e1e9fa"/>
    ${won ? `<rect x="57" y="533" width="${Math.max(8,Math.round(514*won/n))}" height="18" rx="9" fill="${blue}"/>` : ''}
    ${medallion(avatarSvg)}
  </svg>`;
}
