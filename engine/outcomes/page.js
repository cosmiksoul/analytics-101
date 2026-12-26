(() => {
  const selector = document.querySelector('.switch');
  const buttons = [...selector.querySelectorAll('button')];
  function compare(choice) {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === choice));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== choice;
    }
  }
  for (const button of buttons) button.addEventListener('click', () => compare(button));
  compare(buttons[0]);
  selector.hidden = false;

  // Без JS ссылки ведут к пяти обычным разделам, обе диаграммы видны.
  const menu = document.querySelector('.volumes');
  const links = [...menu.querySelectorAll('a')];
  const panels = [...document.querySelectorAll('.profile')];
  function activate(link) {
    for (const item of links) {
      if (item === link) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    }
    for (const panel of panels) panel.hidden = link.hash !== '#' + panel.id;
  }
  const current = () => links.find(item => item.hash === location.hash);
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
      event.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, '', link.hash);
      activate(link);
      const y = document.querySelector('.matrix').getBoundingClientRect().top;
      if (y < document.querySelector('course-nav').offsetHeight || y > innerHeight / 2)
        document.querySelector('.matrix').scrollIntoView();
    });
  }
  activate(current() || links[0]);
  window.addEventListener('hashchange', () => {
    const link = current();
    if (link) activate(link);
    else if (!location.hash || location.hash === '#skills') activate(links[0]);
  });

  // При печати сохраняем примеры и ограничения по всем модулям.
  let closed = [];
  window.addEventListener('beforeprint', () => {
    closed = [...document.querySelectorAll('.outcomes details:not([open])')];
    for (const detail of closed) detail.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const detail of closed) detail.open = false;
  });
})();
