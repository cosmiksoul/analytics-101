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
