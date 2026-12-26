/* Читаем историю до того, как lesson-personal.js зарегистрирует текущий визит. */
(() => {
  'use strict';
  const box = document.getElementById('context');
  if (!box) return;
  const { page, course, route, journal } = window.A101;
  const url = new URL(location.href);
  const from = url.searchParams.get('from');
  const consult = from === 'context' || url.hash === '#context';
  const week = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const history = journal.combined(journal.list('a101-recent'));
  const recent = id => history.some(v => v.id === id && v.at > now - week && v.at <= now);
  const jump = 'a101-context-link';

  // У локальных HTML и при отключённой передаче Referer адреса отправителя может не быть.
  // Метка перехода действует только в этой вкладке и только для выбранного адреса.
  function previousFile() {
    try {
      const item = JSON.parse(sessionStorage.getItem(jump));
      sessionStorage.removeItem(jump);
      if (item?.to === location.href && now - item.at < 60000) return item.file;
    } catch { /* Хранилище недоступно. */ }
    if (!document.referrer || performance.getEntriesByType('navigation')[0]?.type === 'reload') return '';
    const src = new URL(document.referrer);
    if (new URL('.', src).href !== new URL('.', url).href) return '';
    return src.pathname.split('/').pop().replace(/\.html$/, '');
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download') || event.defaultPrevented ||
        event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!/^(?:file|https?):/.test(link.protocol) || new URL('.', link.href).href !== new URL('.', url).href) return;
    try {
      sessionStorage.setItem(jump, JSON.stringify({ file: page.file, to: link.href, at: Date.now() }));
    } catch { /* Достаточно штатного Referer. */ }
  });

  const previous = previousFile();
  const series = box.dataset.series.split(' ');
  const lessons = course.topics.flatMap(t => t.pages)
    .filter(p => series.includes(p.id) && (!route.core || !p.optional || p.id === page.id));
  const index = lessons.findIndex(p => p.id === page.id);
  const adjacent = lessons.find((p, i) => Math.abs(i - index) === 1 && p.file === previous);
  const jumped = /^(da|bi|de|ml|ai|team)-\d+-\d+-/.test(previous) && previous !== page.file && !adjacent;
  // Новая история, пропуск, смена модуля и ссылка на разбор важнее недавнего визита.
  // При чтении подряд условие можно в любой момент развернуть вручную.
  const contiguous = adjacent && (!history.some(v => v.id === adjacent.id) || recent(adjacent.id));
  box.open = consult || jumped || !(contiguous || recent(page.id));
  window.addEventListener('hashchange', () => { if (location.hash === '#context') box.open = true; });
  let restore;
  window.addEventListener('beforeprint', () => { restore = box.open; box.open = true; });
  window.addEventListener('afterprint', () => { box.open = restore; });
})();
