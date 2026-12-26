const {tasks} = data;
const done = t => read('a101-sql-ok-' + t.id) === 1;
const path = /^[a-z0-9-]{1,60}$/.test(query('path') || '') ? query('path') : '';
const taskUrl = t => '?task=' + t.id + (path ? '&path=' + path : '');
let current;
const task = () => current;
const briefs = {
  march: ['orders · order_id, amount, status, order_date', 'Номер и сумма заказа, по убыванию суммы и по возрастанию номера при равенстве.'],
  lights: ['products · product_id, category, price', 'Номер и цена пяти товаров в заданном порядке.'],
  channels: ['customers · country_code, channel', 'Один столбец с уникальными каналами.'],
  countries: ['countries · country_code; customers · country_code, customer_id', 'Код страны и число клиентов для каждой страны, включая страны без регистраций.'],
  quiet: ['customers · customer_id; orders · customer_id, order_id, status', 'Один столбец с номерами клиентов без оплаченных заказов.'],
  revenue: ['orders · order_id, channel, status; order_items · order_id, qty, price', 'Канал, выручка и число проданных единиц.'],
  brands: ['orders · brand, status, amount', 'Бренд, число оплаченных заказов и их сумма.'],
  ratings: ['orders · channel, status, rating', 'Канал, число оплаченных заказов и число заказов с оценкой.'],
  returning: ['orders · customer_id, status', 'Одно число — количество клиентов.'],
  promo: ['orders · promo_code', 'Одно число — количество заказов.'],
  referrals: ['customers · customer_id, referrer_id', 'Один столбец с номерами клиентов без повторов.'],
  refunds: ['orders · order_id, status; order_status_log · order_id, status', 'Один столбец с номерами заказов, по строке на заказ.'],
  top: ['orders · channel, order_id, amount, status', 'Канал, номер и сумма заказа, по строке на канал.'],
  running: ['orders · order_date, amount, status', 'Дата и накопленная выручка, даты по возрастанию.'],
  changes: ['orders · order_date, amount, status', 'Дата и разность выручки; для первой даты — NULL.'],
  receipts: ['items · "order", qty, price; payments · "order", amount', 'Номер заказа, стоимость товаров, полученная оплата. По строке на заказ.'],
  audit: ['orders · "order", total; items · "order"; payments · "order", amount', 'Номер заказа, исходный итог и завышенная сумма. Только заказы с расхождением.']
};
function list() {
  $('task-count').textContent = 'Решено ' + tasks.filter(done).length + ' из ' + tasks.length;
  const old = [...document.querySelectorAll('.tasks details[open]')].map(d => d.dataset.lesson);
  $('task-list').innerHTML = [...new Set(tasks.map(t => t.lesson))].map(id => {
    const l = lessons[id], group = tasks.filter(t => t.lesson === id);
    return `<details data-lesson="${id}" ${task().lesson === id || old.includes(id) ? 'open' : ''}>
      <summary>${tag(l.mod)}<span>${l.num} · ${esc(l.title)}</span><small>${group.filter(done).length}/${group.length}</small></summary>
      ${group.map(t => `<a href="${esc(taskUrl(t))}" data-task="${t.id}" ${t === task() ? 'aria-current="page"' : ''}>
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
  const [tables, result] = briefs[t.id];
  list();
  $('task').innerHTML = `<div class="lab-row"><span class="lab-index">Задание ${idx + 1} / ${tasks.length}</span>
    <span id="task-status" class="lab-success" role="status">${done(t) ? '✓ Решено' : ''}</span></div>
    <h2>${esc(t.title)}</h2><p class="lab-prose">${prose(t.prompt)}</p>
    <div class="trainer-brief"><p><b>Данные</b> ${esc(tables)}</p><p><b>Ответ</b> ${esc(result)}</p></div>
    <div class="lab-row task-cta trainer-launch"><a class="btn accent" id="launch" target="_blank" rel="noopener" href="${esc(href)}">Открыть в Warpbook ↗</a>
    ${next ? `<a class="lab-text" href="${esc(taskUrl(next))}" data-task="${next.id}">Следующее →</a>` : '<a class="lab-text" href="cases.html">К кейсам →</a>'}</div>
    <p class="trainer-help">Новая вкладка. Выполните запрос и проверьте результат в Warpbook. Затем вернитесь сюда к списку или уроку.</p>
    <p id="all-solved" class="lab-success" ${tasks.every(done) ? '' : 'hidden'}>Все задания решены. Повторите это задание или выберите другое в списке.</p>
    ${location.protocol === 'file:' ? '<p class="trainer-warning">В копии с диска отметки между вкладками могут не синхронизироваться. Для сохранения откройте курс на сайте.</p>' : ''}
    <p class="trainer-check">Проверяются значения${t.ordered ? ', порядок столбцов и строк' : ' и порядок столбцов'}. Названия столбцов можно выбрать свои.</p>
    <div class="lab-code"><div class="lab-row"><span>Первый запрос · DuckDB</span><button class="lab-text" id="copy">Копировать</button></div>
    <pre tabindex="0"><code>${esc(t.starter)}</code></pre></div>
    <details class="task-note"><summary>Подсказка</summary><p>${esc(t.hint)}</p></details>
    <details class="task-note"><summary>Решение</summary><pre tabindex="0"><code>${esc(t.solution)}</code></pre></details>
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
  if (path) $('task').querySelector('.lab-lesson').href += '?path=' + path;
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
