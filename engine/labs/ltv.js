const {tasks} = data;
const done = t => read('a101-ltv-ok-' + t.id) === 1;
const selected = () => tasks.find(t => t.id === query('task')) || tasks.find(t => !done(t)) || tasks[0];
const paired = location.protocol !== 'file:' && location.pathname.startsWith('/analytics-101/');
const calculator = (paired ? '' : 'https://cosmiksoul.github.io') + '/retention-calculator/';
const path = /^[a-z0-9-]{1,60}$/.test(query('path') || '') ? query('path') : '';
const url = t => '?task=' + t.id + (path ? '&path=' + path : '');
let current;
function sync() {
  $('task-count').textContent = 'Решено ' + tasks.filter(done).length + ' из ' + tasks.length;
  for (const a of $('task-list').children) {
    const t = tasks.find(row => row.id === a.dataset.task);
    a.toggleAttribute('data-done', done(t));
    a.firstChild.textContent = done(t) ? '✓' : String(tasks.indexOf(t) + 1).padStart(2, '0');
    a.firstChild.setAttribute('aria-label', done(t) ? 'Решено' : 'Задание ' + (tasks.indexOf(t) + 1));
  }
  $('task-status').textContent = done(current) ? '✓ Решено' : '';
}
function renderTask(focus = false) {
  current = selected();
  const t = current, idx = tasks.indexOf(t), next = tasks[idx + 1];
  const href = calculator + '?course=analytics-101&' + url(t).slice(1);
  $('task-list').innerHTML = tasks.map(item =>
    `<a href="${esc(url(item))}" data-task="${item.id}" ${item === t ? 'aria-current="page"' : ''}><span></span>${esc(item.title)}</a>`
  ).join('');
  $('task').innerHTML = `<div class="lab-row"><span class="lab-index">Задание ${idx + 1} / ${tasks.length}</span>
    <span id="task-status" class="lab-success" role="status"></span></div>
    <h2>${esc(t.title)}</h2><p class="lab-prose">${prose(t.prompt)}</p>
    <div class="lab-row task-cta"><a class="btn accent" id="launch" target="_blank" rel="noopener" href="${esc(href)}">Открыть в калькуляторе ↗</a>
      ${next ? `<a class="lab-text" href="${esc(url(next))}" data-task="${next.id}">Следующее →</a>` : '<a class="lab-text" href="cases.html">К кейсам →</a>'}
    </div>
    <p class="lab-muted">Данные уже заполнены. В новой вкладке можно менять параметры, взять подсказку и проверить ответ.</p>
    ${link(t.lesson)}`;
  if (path) $('task').querySelector('.lab-lesson').href += '?path=' + path;
  sync();
  if (focus) focusHeading($('task'));
}
$('lab').addEventListener('click', e => {
  const a = e.target.closest('a[data-task]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.pushState(null, '', a.href);
  renderTask(true);
});
window.addEventListener('popstate', () => { if (!location.hash) renderTask(true); });
window.addEventListener('storage', e => { if (!e.key || e.key.startsWith('a101-ltv-ok-')) sync(); });
window.addEventListener('pageshow', sync);
renderTask();
