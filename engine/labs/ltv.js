const {tasks} = data;
const s = data.scenario;
const done = t => read('a101-ltv-ok-' + t.id) === 1;
const selected = () => tasks.find(t => t.id === query('task')) || tasks.find(t => !done(t)) || tasks[0];
const paired = location.protocol !== 'file:' && location.pathname.startsWith('/analytics-101/');
const calculator = (paired ? '' : 'https://cosmiksoul.github.io') + '/retention-calculator/';
const path = /^[a-z0-9-]{1,60}$/.test(query('path') || '') ? query('path') : '';
const url = t => '?task=' + t.id + (path ? '&path=' + path : '');
let current;
const inputs = {
  returns: ['Исходная когорта — 100 подписчиков. В М3 открыли приложение 50, ещё 12 вернулись только в М4.',
    'Целый процент удержания в М3. Выберите значение на шкале.'],
  cohort: [s.cohortSize + ' установок · ' + s.improved + ' % подписок · ' + s.arpuPerPeriod + ' $ за месяц подписки · CAC ' + s.cacInput + ' $ за установку. Удержание в М1, М3, М6 — ' + s.retention.join(', ') + ' %. Период — ' + s.horizon + ' мес.',
    'Выберите, какую из трёх сумм сравнить с CAC.'],
  forecast: ['Наблюдения за М1 и М3 — ' + s.retention.slice(0, 2).join(' и ') + ' %. Новое наблюдение за М6 — ' + s.retention[2] + ' %. Горизонт — ' + s.horizon + ' мес.',
    'Добавьте наблюдение и выберите направление изменения прогноза на М12.'],
  refunds: ['Подписка — ' + s.arpuPerPeriod + ' $ в месяц · конверсия — ' + s.improved + ' % · CAC — ' + s.cacInput + ' $ за установку. Удержание в М1, М3, М6 — ' + s.retention.join(', ') + ' %. Других расходов нет.',
    'Максимальный целый процент возвратов, при котором выручка покрывает CAC.'],
  payback: ['CAC — ' + s.cacInput + ' $ за установку · конверсия — ' + s.improved + ' % · подписка — ' + s.arpuPerPeriod + ' $ в месяц. Удержание в М1, М3, М6 — ' + s.retention.join(', ') + ' %. Обслуживание — ' + s.costPct + ' % выручки, возвратов нет.',
    'Первый месяц окупаемости по маржинальному доходу. Можно выбрать месяц до 24-го, включая месяцы после года.'],
  channel: [s.channels.map(c => c.name + ' — ' + c.conversion + ' % подписок, CAC ' + c.cac + ' $').join('; ') + '. На канал — ' + s.cohortSize + ' установок. Обслуживание — ' + s.costPct + ' % выручки. Удержание одинаковое.',
    'Выберите один канал с наибольшим доходом после расходов за год.']
};
function sync() {
  $('task-count').textContent = 'Решено ' + tasks.filter(done).length + ' из ' + tasks.length;
  $('all-solved').hidden = !tasks.every(done);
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
  const [facts, result] = inputs[t.id];
  const href = calculator + '?course=analytics-101&' + url(t).slice(1);
  $('task-list').innerHTML = tasks.map(item =>
    `<a href="${esc(url(item))}" data-task="${item.id}" ${item === t ? 'aria-current="page"' : ''}><span></span>${esc(item.title)}</a>`
  ).join('');
  $('task').innerHTML = `<div class="lab-row"><span class="lab-index">Задание ${idx + 1} / ${tasks.length}</span>
    <span id="task-status" class="lab-success" role="status"></span></div>
    <h2>${esc(t.title)}</h2><p class="lab-prose">${prose(t.prompt)}</p>
    <div class="trainer-brief"><p><b>Данные</b> ${esc(facts)}</p><p><b>Ответ</b> ${esc(result)}</p></div>
    <div class="lab-row task-cta"><a class="btn accent" id="launch" target="_blank" rel="noopener" href="${esc(href)}">Открыть в калькуляторе ↗</a>
      ${next ? `<a class="lab-text" href="${esc(url(next))}" data-task="${next.id}">Следующее →</a>` : '<a class="lab-text" href="cases.html">К кейсам →</a>'}
    </div>
    <p class="trainer-help">Новая вкладка. Данные уже заполнены. Выберите ответ и нажмите «Проверить ответ». Затем вернитесь к списку или уроку.</p>
    <p id="all-solved" class="lab-success" hidden>Все задания решены. Повторите любое задание или выберите другое в списке.</p>
    ${location.protocol === 'file:' ? '<p class="trainer-warning">В копии с диска отметки между вкладками могут не синхронизироваться. Для сохранения откройте курс на сайте.</p>' : ''}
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
