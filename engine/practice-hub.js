// The same diagrams identify the short case and its corresponding notebook.
const { formats, tasks: exercises, books, study } = window.A101;
const { $, read, ids, sync } = study;
const paired = location.protocol !== 'file:' && location.pathname.startsWith('/analytics-101/');
const base = paired ? '/warpbook/' : 'https://cosmiksoul.github.io/warpbook/';
const keys = Object.keys(books);
const finished = id => read('a101-wb-done-' + id) === 1;
const draft = id => !!read('a101.warpbook.book.' + id + '.work.quackbook.report')?.blocks?.length;
const href = id => base + '?course=analytics-101&case=' + id;

for (const id of keys) {
  const block = $('book-' + id);
  block.querySelector('svg').innerHTML = diagrams[id];
  for (const link of block.querySelectorAll('a[target="_blank"]')) link.href = href(id);
}

const cards = [...document.querySelectorAll('.hub-formats a')];
for (const card of cards) {
  card.insertAdjacentHTML('beforeend', '<span class="hub-status"></span><progress aria-hidden="true"></progress>');
}

function refreshHub() {
  const marked = ids('a101-practice');
  const short = Object.keys(formats.cases);
  const completed = {
    tasks: [Object.keys(exercises), key => marked.has(key)],
    cases: [short, key => read('a101-case-' + key) === formats.cases[key]],
    sql: [formats.sql, key => read('a101-sql-ok-' + key) === 1],
    ltv: [formats.ltv, key => read('a101-ltv-ok-' + key) === 1],
    books: [keys, finished]
  };
  for (const card of cards) {
    const [all, done] = completed[card.dataset.format];
    const n = all.filter(done).length;
    const bar = card.querySelector('progress');
    bar.max = all.length;
    bar.value = n;
    card.querySelector('.hub-status').textContent = n === all.length ? '✓ Все пройдены' : n + ' из ' + all.length;
  }
  for (const id of keys) {
    const link = $('book-' + id).querySelector('[data-investigate]');
    link.textContent = finished(id) ? '✓ Пройдено ↗' : draft(id) ? 'Продолжить ↗' : 'Открыть блокнот ↗';
    link.setAttribute('aria-label', link.textContent + ' · ' + books[id][0]);
  }
  const next = $('hub-next');
  const active = keys.filter(id => !finished(id) && draft(id));
  const resume = $('hub-resume');
  for (const old of resume.querySelectorAll('a:not(#hub-next)')) old.remove();
  next.removeAttribute('target');
  next.removeAttribute('rel');
  function launch(link, id, label) {
    link.href = href(id);
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = label + ' ↗';
  }
  const pending = window.A101.search.cases.find(c => read('a101-case-' + c.key) > 0 && !completed.cases[1](c.key));
  const related = keys.find(id => !finished(id) && completed.cases[1](id));
  if (active.length) {
    active.forEach((id, i) => {
      const link = i ? resume.appendChild(document.createElement('a')) : next;
      launch(link, id, 'Продолжить исследование «' + books[id][0] + '»');
    });
  } else if (pending) {
    next.href = 'cases.html?case=' + pending.key;
    next.textContent = 'Продолжить кейс «' + pending.title + '» →';
  } else if (related) {
    launch(next, related, 'Исследовать пройденный кейс «' + books[related][0] + '»');
  } else if (keys.every(finished)) {
    next.href = 'personal.html#overview';
    next.textContent = 'Перейти к результатам →';
  } else {
    const id = keys.find(id => !finished(id));
    launch(next, id, 'Открыть исследование «' + books[id][0] + '» · ' + books[id][2] + ' мин');
  }
}
refreshHub();
sync(refreshHub);
$('taskList').addEventListener('change', refreshHub);
$('taskFeedback').addEventListener('click', refreshHub);

// Keep filtered links from lessons and the personal dashboard at their results.
if (location.search && !location.hash) $('catalog').scrollIntoView();
