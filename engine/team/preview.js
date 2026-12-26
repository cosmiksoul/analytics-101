(() => {
  const pick = document.querySelector('#tp-pick');
  const reply = document.querySelector('#tp-reply');
  const retry = document.querySelector('#tp-retry');
  const answers = {
    report: 'Возьмите прошлую неделю. Только как я по этому отчёту пойму, хватит ли нам людей вечером?',
    decision: 'В пятницу в десять утверждаем график. Хочу понять, стоит ли оплачивать дополнительные часы в «Речном».'
  };
  let last;
  pick.hidden = false;
  pick.addEventListener('click', event => {
    const button = event.target.closest('[data-choice]');
    if (!button) return;
    last = button;
    pick.hidden = true;
    reply.hidden = false;
    reply.querySelector('.tp-mine').textContent = button.textContent;
    reply.querySelector('.tp-msg').textContent = 'Олег · ' + answers[button.dataset.choice];
    retry.focus({preventScroll:true});
  });
  retry.addEventListener('click', () => {
    reply.hidden = true;
    pick.hidden = false;
    last.focus({preventScroll:true});
  });

  const chapters = [...document.querySelectorAll('.tp-ch')];
  const links = document.querySelectorAll('.tp-grid nav a');
  const plans = [...document.querySelectorAll('.tp-plan')];
  const toggle = document.querySelector('#tp-expand');
  toggle.hidden = false;
  function label() {
    toggle.textContent = plans.every(x => x.open) ? 'Свернуть все планы' : 'Развернуть все планы';
  }
  toggle.addEventListener('click', () => {
    const value = plans.some(x => !x.open);
    plans.forEach(x => x.open = value);
  });
  plans.forEach(x => x.addEventListener('toggle', label));
  function mark() {
    const offset = parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) || 0;
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const index = Math.max(0, chapters.filter(x => x.getBoundingClientRect().top <= offset+inset+12).length - 1);
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function openPlan() {
    const target = document.getElementById(location.hash.slice(1));
    if (target && target.matches('.tp-plan')) {
      target.open = true;
      requestAnimationFrame(() => target.scrollIntoView());
    }
  }
  addEventListener('hashchange', openPlan);
  addEventListener('scroll', mark, {passive:true});
  openPlan();
  mark();
})();
