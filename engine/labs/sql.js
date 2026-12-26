const {tasks} = data;
const done = t => read('a101-sql-ok-' + t.id) === 1;
let current;
const task = () => current;
const packs = {
  shop: ['Магазин', 'orders · order_items · customers · countries · products · order_status_log'],
  checks: ['Касса', 'orders · items · payments']
};
function list() {
  $('task-count').textContent = 'Решено ' + tasks.filter(done).length + ' из ' + tasks.length;
  const old = [...document.querySelectorAll('.tasks details[open]')].map(d => d.dataset.lesson);
  $('task-list').innerHTML = [...new Set(tasks.map(t => t.lesson))].map(id => {
    const l = lessons[id], group = tasks.filter(t => t.lesson === id);
    return `<details data-lesson="${id}" ${task().lesson === id || old.includes(id) ? 'open' : ''}>
      <summary>${tag(l.mod)}<span>${l.num} · ${esc(l.title)}</span><small>${group.filter(done).length}/${group.length}</small></summary>
      ${group.map(t => `<a href="?task=${t.id}" data-task="${t.id}" ${t === task() ? 'aria-current="page"' : ''}>
      <span class="task-dot">${done(t) ? '✓' : '·'}</span>${esc(t.title)}</a>`).join('')}</details>`;
  }).join('');
}
function renderTask(focus = false) {
  current = tasks.find(t => t.id === query('task')) || tasks.find(t => !done(t)) || tasks[0];
  const t = task(), idx = tasks.indexOf(t);
  const next = tasks[idx + 1];
  const paired = location.protocol !== 'file:' && location.pathname.startsWith('/analytics-101/');
  const base = paired ? '/warpbook/' : 'https://cosmiksoul.github.io/warpbook/';
  const href = base + '?course=analytics-101&task=' + t.id;
  const [name, tables] = packs[t.pack];
  list();
  $('task').innerHTML = `<div class="lab-row"><span class="lab-index">Задание ${idx + 1} / ${tasks.length}</span>
    <span id="task-status" class="lab-success">${done(t) ? '✓ Решено' : ''}</span></div>
    <p id="all-solved" class="lab-success" ${tasks.every(done) ? '' : 'hidden'}>Все задания решены. Повторите это задание или выберите другое в списке.</p>
    <h2>${esc(t.title)}</h2><p class="lab-prose">${prose(t.prompt)}</p>
    <div class="lab-code"><div class="lab-row"><span>Первый запрос · DuckDB</span><button class="lab-text" id="copy">Копировать</button></div>
    <pre tabindex="0"><code>${esc(t.starter)}</code></pre></div>
    <div class="lab-row task-cta"><a class="btn accent" id="launch" target="_blank" rel="noopener" href="${esc(href)}">Открыть в Warpbook ↗</a>
    ${next ? `<a class="lab-text" href="?task=${next.id}" data-task="${next.id}">Следующее →</a>` : '<a class="lab-text" href="cases.html">К кейсам →</a>'}</div>
    <p class="lab-muted">Откроется новая вкладка. Проверяются значения${t.ordered ? ', порядок столбцов и строк' : ' и порядок столбцов'}. Названия столбцов можно выбрать свои.</p>
    <details class="task-note"><summary>Подсказка</summary><p>${esc(t.hint)}</p></details>
    <details class="task-note"><summary>Решение</summary><pre tabindex="0"><code>${esc(t.solution)}</code></pre></details>
    <p class="lab-muted">База «${name}»</p><p class="lab-tables">${tables}</p>
    ${link(t.lesson)}
    ${t.pack === 'checks' ? '<a href="cases.html?case=payments" class="lab-text">Кейс о сверке платежей →</a>' : ''}`;
  $('copy').onclick = async e => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(t.starter);
      b.textContent = 'Скопировано';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('.lab-code code'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      b.textContent = 'Текст выделен';
    }
  };
  if (focus) focusHeading($('task'));
}
$('lab').addEventListener('click', e => {
  const a = e.target.closest('a[data-task]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.pushState(null, '', a.href);
  renderTask(true);
});
window.addEventListener('popstate', () => {
  if (!location.hash) renderTask(true);
});
function sync() {
  list();
  $('all-solved').hidden = !tasks.every(done);
  $('task-status').textContent = done(task()) ? '✓ Решено' : '';
}
window.addEventListener('storage', e => { if (!e.key || e.key.startsWith('a101-sql-ok-')) sync(); });
window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
renderTask();
