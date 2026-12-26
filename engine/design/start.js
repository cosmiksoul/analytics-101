// All examples run in memory. Only the links below open real course activities.
(() => {
  'use strict';
  const page = document.querySelector('main.start');
  const get = selector => page.querySelector(selector);
  const all = selector => [...page.querySelectorAll(selector)];

  function choices(selector, show) {
    const buttons = all(selector + ' button');
    function select(index) {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
      show(index);
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
    select(0);
  }

  const nav = get('.tour');
  const toggle = get('.tour-menu');
  const jumps = all('#tour-links a');
  const steps = jumps.map(a => get(a.hash));
  function collapse() {
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) collapse();
  });
  nav.addEventListener('focusout', e => {
    if (!nav.contains(e.relatedTarget)) collapse();
  });
  nav.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      collapse();
      toggle.focus();
    }
  });
  let current = -1;
  function follow() {
    const top = nav.getBoundingClientRect().bottom + Math.min(110, innerHeight * 0.18);
    const active = Math.max(0, steps.findLastIndex(step => step.getBoundingClientRect().top <= top));
    if (active === current) return;
    current = active;
    jumps.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    toggle.querySelector('span').textContent = (active + 1) + ' из ' + steps.length;
    toggle.querySelector('strong').textContent = jumps[active].lastChild.textContent;
  }
  window.addEventListener('scroll', follow, {passive: true});
  window.addEventListener('resize', follow);
  follow();

  const chart = get('.orders');
  const chartTitle = get('.receipt-head h3');
  const originalTitle = chartTitle.textContent;
  const values = all('.orders b').map(b => Number(b.textContent.replace(/\s/g, '')));
  const gross = values.reduce((a, b) => a + b);
  const number = new Intl.NumberFormat('ru-RU');
  const money = n => number.format(n) + ' ₽';
  const bars = all('.orders div');
  bars.forEach((bar, i) => bar.style.setProperty('--height', 100 * values[i] / Math.max(...values) + '%'));
  const note = get('.verdict');
  const answers = all('.answers button');
  const hint = note.textContent;
  function showAmounts(discount) {
    chartTitle.textContent = discount ? 'После скидки, ₽' : originalTitle;
    chart.classList.toggle('discount', discount);
    chart.setAttribute('aria-label', discount ? 'Суммы после скидки в рублях' : 'Суммы в выгрузке в рублях');
    bars.forEach((bar, i) => {
      bar.querySelector('b').textContent = number.format(discount ? Math.round(values[i] * 0.9) : values[i]);
    });
  }
  let before;
  choices('#source-choice', index => {
    before = index === 0;
    showAmounts(false);
    note.textContent = hint;
    note.removeAttribute('data-result');
    answers.forEach(b => b.removeAttribute('data-result'));
  });
  answers.forEach(button => button.addEventListener('click', () => {
    const discount = before ? Math.round(gross * 0.1) : 0;
    const correct = Number(button.value) === gross - discount;
    answers.forEach(b => b.removeAttribute('data-result'));
    button.dataset.result = note.dataset.result = correct ? 'right' : 'wrong';
    showAmounts(before);
    note.textContent = (correct ? 'Верно. ' : 'Попробуйте ещё раз. ') + (before
      ? 'В файле цены до скидки. Вычитаем 10% из суммы заказов. ' + money(gross) + ' − ' + money(discount) + ' = ' + money(gross - discount) + '.'
      : 'В чеках скидку уже учли. Покупатели заплатили ' + money(gross) + '. Если вычесть скидку ещё раз, выручка окажется заниженной.');
    if (note.getBoundingClientRect().bottom > innerHeight) note.scrollIntoView({block: 'nearest'});
  }));

  // Use the same artwork as the public collection, without reading the reader's awards.
  const {publicItems, medal} = window.CourseBadges;
  const catalog = new Map(publicItems().map(item => [item.id, item]));
  const prizes = all('[data-prize]').map(button => {
    const item = catalog.get(button.dataset.prize);
    const detail = button.textContent;
    button.setAttribute('aria-label', item.title);
    button.title = item.title;
    button.innerHTML = medal(item, true);
    return {item, detail};
  });
  choices('.badges-row', index => {
    const {item, detail} = prizes[index];
    get('.show-prize div').innerHTML = medal(item, true);
    get('.show-prize strong').textContent = item.title;
    get('.show-prize span').textContent = detail;
  });
  get('#my-badges').hash = 'badges';

  function panels(selector, target) {
    const views = all(target + ' > div');
    choices(selector, index => views.forEach((panel, i) => panel.hidden = index !== i));
  }
  panels('.storage .switch', '.storage-info');
  panels('.ladder', '.lab-examples');

  const routes = window.A101.routes;
  const select = get('#career');
  for (const [key, route] of Object.entries(routes)) {
    select.add(new Option(route.title, key));
  }
  function preview() {
    const route = routes[select.value];
    get('.planner ol').replaceChildren(...route.stages.slice(0, 3).map(title => {
      const row = document.createElement('li');
      row.textContent = title;
      return row;
    }));
    get('#open-route').hash = select.value;
  }
  select.addEventListener('change', preview);
  preview();
})();
