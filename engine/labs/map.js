const {chapters, edges, modules} = data;
const all = Object.entries(chapters);
const nodes = new Map(), adjacent = new Map(all.map(([unit]) => [unit, []]));
for (const [a,b,why] of edges) {
  adjacent.get(lessons[a].unit).push([a,b,why]);
  adjacent.get(lessons[b].unit).push([b,a,why]);
}
const modNames = {da: 'Аналитика', de: 'Инженерия', bi: 'Визуализация', ml: 'Прогнозы', ai: 'Помощники', team:'Команда'};
const title = unit => labels[chapters[unit].mod] + ' ' + chapters[unit].n + ' · ' + chapters[unit].name;
const node = unit => nodes.get(unit);
const progress = () => {
  const values = read(data.storage);
  return new Set(Array.isArray(values) ? values : []);
};
const initial = () => {
  const id = query('lesson');
  if (Object.hasOwn(lessons, id)) return id;
  const last = read('a101-last')?.id;
  return Object.hasOwn(lessons, last) ? last : 'da-3-2';
};
let selected = initial();
const rails = $('rails');
rails.innerHTML = Object.keys(modules).map(mod => {
  const units = all.filter(([,c]) => c.mod === mod);
  return `<div class="rail" data-mod="${mod}">
    <span class="rail-name">${labels[mod]}<span>${modNames[mod]}</span></span>
    <div class="stations" style="--units:${units.length}">
      ${units.map(([unit,c]) => `<button type="button" class="station" data-unit="${unit}" title="${esc(title(unit))}">
        <span>${c.n}</span></button>`).join('')}
    </div></div>`;
}).join('');
rails.querySelectorAll('.station').forEach(b => nodes.set(b.dataset.unit, b));
const capacity = Math.max(...Object.keys(modules).map(m => all.filter(([,c]) => c.mod === m).length));
rails.style.setProperty('--capacity', capacity);
const mobile = () => matchMedia('(max-width: 760px)').matches;
function related() {
  const edges = adjacent.get(lessons[selected].unit);
  const also = Object.entries(data.extra[selected] || {}).map(([target, kind]) => [
    selected, target, kind === 'before' ? 'Понадобится перед чтением выбранного урока.' : 'Здесь пригодится материал выбранного урока.'
  ]);
  return [...edges, ...also];
}
const linked = () => [...new Set(related().map(([,b]) => lessons[b].unit))];
function relation([from, to, why]) {
  const source = lessons[from], target = lessons[to];
  return `<article data-mod="${target.mod}">
    ${link(to)}
    <p>${esc(why)}</p>
    <button type="button" class="lab-text" data-go="${to}"
      aria-label="Показать на карте ${labels[target.mod]} ${target.num}">Показать на карте</button>
    ${from === selected ? '' : `<a class="map-from" href="${source.url}">Из урока ${labels[source.mod]} ${source.num} · ${esc(source.title)}</a>`}
  </article>`;
}
function draw() {
  const svg = $('connections'), bounds = svg.getBoundingClientRect();
  const point = unit => {
    const r = node(unit).getBoundingClientRect();
    return [r.left + r.width/2 - bounds.left, r.top + r.height/2 - bounds.top];
  };
  // На телефоне схема повёрнута. Дальние связи проводим в промежутках
  // между номерами, чтобы линия не проходила через постороннюю главу.
  const vertical = mobile();
  const toXY = ([x, y]) => vertical ? [y, x] : [x, y];
  const pos = unit => toXY(point(unit));
  const xy = (x, y) => toXY([x, y]).join(' ');
  const [x, y] = pos(lessons[selected].unit);
  const [first, top] = pos(all[0][0]);
  const second = all.find(([,c]) => c.mod !== all[0][1].mod);
  if (!second) return;
  const dx = pos(all[1][0])[0] - first, dy = pos(second[0])[1] - top;
  if (dx <= 0 || dy <= 0) return;
  svg.innerHTML = linked().map(unit => {
    const [u, v] = pos(unit);
    const hops = Math.abs(Math.round((v - y) / dy));
    let path = 'M' + xy(x, y), previousX = x, previousY = y;
    for (let i = 1; i <= hops; i++) {
      const ideal = x + (u - x) * i / hops;
      const column = Math.max(0, Math.min(capacity-2, Math.floor((ideal - first) / dx)));
      const tx = i === hops ? u : first + (column + .5) * dx;
      const ty = y + (v - y) * i / hops, mid = (previousY + ty) / 2;
      if (Math.abs(tx - previousX) > dx * 1.5) {
        const radius = Math.sign(tx - previousX) * 18;
        path += ` Q${xy(previousX,mid)} ${xy(previousX+radius,mid)} L${xy(tx-radius,mid)} Q${xy(tx,mid)} ${xy(tx,ty)}`;
      } else {
        path += ` C${xy(previousX,mid)} ${xy(tx,mid)} ${xy(tx,ty)}`;
      }
      previousX = tx;
      previousY = ty;
    }
    return `<path d="${path}" data-mod="${chapters[unit].mod}"/>`;
  }).join('');
}
function update() {
  const done = progress();
  const current = lessons[selected].unit;
  const t = chapters[current], targets = linked();
  const finished = c => c.lessons.filter(id => done.has(id)).length;
  for (const [unit,c] of all) {
    const b = node(unit);
    const count = finished(c);
    b.classList.toggle('related', targets.includes(unit));
    b.classList.toggle('learned', count === c.lessons.length);
    b.setAttribute('aria-pressed', String(current === unit));
    b.setAttribute('aria-label', title(unit) + '. Пройдено ' + count + ' из ' + c.lessons.length);
  }
  $('map-name').textContent = title(current);
  const links = related();
  const direct = links.filter(([from]) => from === selected);
  const rest = links.filter(([from]) => from !== selected);
  const heading = direct.length ? 'Связи урока ' + labels[t.mod] + ' ' + lessons[selected].num
    : 'Связи главы ' + labels[t.mod] + ' ' + t.n;
  const more = $('map-detail').querySelector('.map-more[open]')?.dataset.lesson === selected;
  $('map-detail').innerHTML = `<div class="map-selection" data-mod="${t.mod}">
    <div class="lab-row">${tag(t.mod)}<span class="lab-muted">Пройдено ${finished(t)} из ${t.lessons.length}</span></div>
    <h2>${esc(t.name)}</h2>
    ${t.lessons.map(id => `<a href="${lessons[id].url}" class="map-lesson ${id === selected ? 'marked' : ''}">
       <span>${lessons[id].num}</span><span>${esc(lessons[id].title)}${lessons[id].optional ? ' · на выбор' : ''}</span>${done.has(id) ? '✓' : '↗'}</a>`).join('')}
    <a class="lab-text" href="course.html#${t.mod}-${t.n}">К оглавлению главы →</a>
    </div><section class="map-relations"><div class="lab-row"><h2>${esc(heading)}</h2>
    <a href="#map-board" id="return-map" class="lab-text">К карте ↑</a></div>
    ${(direct.length ? direct : rest).map(relation).join('') || '<p>Для этой главы пока нет связей.</p>'}
    ${direct.length && rest.length ? `<details class="map-more" data-lesson="${selected}"${more ? ' open' : ''}>
      <summary>Другие связи главы (${rest.length})</summary>${rest.map(relation).join('')}
    </details>` : ''}
    </section>`;
  draw();
}
const search = $('map-find');
function select(id, origin) {
  selected = id;
  search.value = '';
  find();
  const url = new URL(location.href);
  url.hash = '';
  url.searchParams.set('lesson', id);
  history.pushState(null, '', url.href);
  update();
  if (origin === 'related' || origin === 'search') {
    focusHeading($('map-board'));
  } else if (mobile()) {
    focusHeading($('map-detail').querySelector('h2'));
  }
}
rails.addEventListener('click', e => {
  const b = e.target.closest('.station');
  if (b) select(chapters[b.dataset.unit].lessons[0], 'rail');
});
$('lab').addEventListener('click', e => {
  const b = e.target.closest('button[data-go]');
  if (b) select(b.dataset.go, b.closest('#map-hits') ? 'search' : 'related');
});
for (const [unit,b] of nodes) {
  const name = () => { $('map-name').textContent = title(unit); };
  const reset = () => { $('map-name').textContent = title(lessons[selected].unit); };
  b.addEventListener('mouseenter', name);
  b.addEventListener('focus', name);
  b.addEventListener('mouseleave', reset);
  b.addEventListener('blur', reset);
  b.addEventListener('keydown', e => {
    const directions = {ArrowRight:[0,1], ArrowLeft:[0,-1], ArrowUp:[-1,0], ArrowDown:[1,0]};
    if (!directions[e.key]) return;
    e.preventDefault();
    let [m,n] = directions[e.key];
    if (mobile()) [m,n] = [n,m];
    const c = chapters[unit], keys = Object.keys(modules);
    const target = keys[keys.indexOf(c.mod) + m];
    const nearby = all.filter(([,t]) => t.mod === target);
    if (!nearby.length) return;
    const item = nearby[Math.min(nearby.length - 1, Math.max(0, Number(c.n) - 1 + n))];
    node(item[0]).focus();
  });
}
function fold(s) {
  return s.toLowerCase().replace(/ё/g, 'е').replace(/[-—–‑]/g,' ').replace(/\s+/g,' ').trim();
}
function find() {
  const words = fold(search.value);
  const hits = $('map-hits');
  hits.hidden = !words;
  const html = [];
  for (const [unit,c] of all) {
    const prefix = title(unit) + ' ' + modules[c.mod];
    const id = c.lessons.find(k => {
      const l = lessons[k], text = fold(prefix + ' ' + l.num + ' ' + l.title);
      return words.split(' ').every(w => text.includes(w));
    });
    node(unit).classList.toggle('dim', !!words && !id);
    if (id && words) html.push(`<button data-go="${id}" type="button">${tag(c.mod)}<span>${esc(c.name)} · ${lessons[id].num} ${esc(lessons[id].title)}</span></button>`);
  }
  hits.innerHTML = html.join('') || 'Ничего не найдено. Попробуйте другое название.';
}
search.addEventListener('input', find);
search.addEventListener('keydown', e => {
  if (e.key === 'Enter') $('map-hits button')?.click();
  if (e.key === 'Escape') { search.value = ''; find(); }
});
window.addEventListener('popstate', () => { selected = initial(); update(); });
window.addEventListener('pageshow', () => { update(); find(); });
window.addEventListener('storage', e => { if (!e.key || e.key === data.storage) update(); });
if (window.ResizeObserver) new ResizeObserver(draw).observe(rails);
else window.addEventListener('resize', draw);
update();
