/* Настройка общая для всех модулей. Ни ответов, ни номера анкеты в ней нет. */
(() => {
  const key = 'a101-survey-hidden';
  const invites = document.querySelectorAll('div.survey-invite');
  const display = hidden => invites.forEach(el => { el.hidden = hidden; });
  function dismiss() {
    display(true);
    try { localStorage.setItem(key, '1'); } catch { /* Скрыто на открытой странице. */ }
  }
  if (document.body.dataset.screen === 'survey') {
    window.addEventListener('a101-survey-sent', dismiss);
  }
  if (!invites.length) return;
  function restore() {
    try { display(localStorage.getItem(key) === '1'); } catch { display(false); }
  }
  for (const invite of invites) {
    invite.querySelector('.survey-dismiss').onclick = () => {
      dismiss();
      invite.parentElement.querySelector('.note a, .toc a')?.focus({preventScroll:true});
    };
  }
  restore();
  window.addEventListener('pageshow', e => { if (e.persisted) restore(); });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) restore(); });
})();

/* Декоративные рисунки не подменяют ссылки, обработчики и данные курса. */
(() => {
  const ui = window.CourseUI;
  if (!ui) return;
  for (const node of document.querySelectorAll('[data-icon]')) {
    node.outerHTML = ui.icon(node.dataset.icon);
  }
  for (const node of document.querySelectorAll('[data-volume]')) {
    node.outerHTML = ui.volume(node.dataset.volume);
  }
  const guide = document.querySelector('.guide-head');
  if (guide) {
    const mod = location.pathname.split('/').pop().split('-')[0];
    guide.insertAdjacentHTML('afterbegin', ui.volume(mod));
  }
  document.querySelectorAll('[data-figure]').forEach((el, i) => {
    el.innerHTML = ui.plate(el.dataset.figure, i);
  });
  const cover = document.querySelector('.cover #book');
  if (cover) {
    const draw = () => { cover.innerHTML = book(document.documentElement.dataset.theme === 'dark'); };
    draw();
    window.addEventListener('a101-theme-change', draw);
  }
})();
