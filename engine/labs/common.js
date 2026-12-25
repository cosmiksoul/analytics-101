const $ = id => document.getElementById(id);
const data = JSON.parse($('lab-data').textContent);
const { lessons } = data;
const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const labels = {da: 'DA', bi: 'BI', de: 'DE', ml: 'ML', ai: 'AI'};
const prose = value => esc(value).replace(/(\d) (?=\d{3}\b|[%₽])/g, '$1\u00a0').replace(/№ /g, '№\u00a0');
const tag = id => `<span class="lab-tag" data-mod="${id}">${labels[id] || esc(id)}</span>`;
const read = (key, fallback = null) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
};
const query = key => new URL(location.href).searchParams.get(key);
const link = (id, name = '') => {
  const l = lessons[id];
  return `<a class="lab-lesson" href="${l.url}">${tag(l.mod)}<span>${l.num} · ${esc(name || l.title)}</span><span aria-hidden="true">↗</span></a>`;
};
const focusHeading = el => {
  el.tabIndex = -1;
  el.focus({preventScroll: true});
  el.scrollIntoView({block: 'start'});
};
