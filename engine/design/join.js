/* Сцена на главной. Две независимые кнопки добавляют в отчёт строки без пары. */
(() => {
  'use strict';
  const board = document.getElementById('vennDemo');
  if (!board) return;
  const $ = sel => board.querySelector(sel);
  const tabs = [...board.querySelectorAll('[data-join]')];
  const play = $('#joinPlay');
  const nina = $('#nina'), guest = $('#guestOrder'), table = $('#joinTable');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const modes = {
    inner: {
      left: false, right: false,
      title: 'Только совпадения',
      note: $('#explain p').textContent
    },
    left: {
      left: true, right: false,
      title: 'Все клиенты, даже без заказов',
      note: 'Нина вернулась. У неё нет заказа, поэтому вместо номера и суммы стоит NULL. Так SQL обозначает отсутствие значения.'
    },
    right: {
      left: false, right: true,
      title: 'Все заказы, даже гостевые',
      note: 'Заказ №704 на 900\u00a0₽ оформил гость. В таблице клиентов его нет, поэтому вместо имени в отчёте стоит NULL.'
    },
    full: {
      left: true, right: true,
      title: 'Все клиенты и все заказы',
      note: 'В отчёте пять строк. К трём парам добавились Нина без заказа и гостевой заказ №704.'
    }
  };

  function glyph({left, right}) {
    const disk = (x, on) => '<circle cx="' + x + '" cy="10" r="8" fill="currentColor" fill-opacity="' + (on ? '.9' : '0') + '" stroke="currentColor" stroke-width="1.4"/>';
    return '<svg class="join-mini" viewBox="0 0 30 20" aria-hidden="true">' +
      disk(10, left) + disk(20, right) +
      '<path d="M15 3.75a8 8 0 0 1 0 12.5a8 8 0 0 1 0-12.5Z" fill="currentColor"/></svg>';
  }

  // Движение из круга к новой строке связывает схему с результатом.
  const flights = new Set();
  function linkRow(source, dest, delay = 0) {
    if (motion.matches || !dest.animate) return;
    const a = source.getBoundingClientRect(), b = dest.getBoundingClientRect();
    if (!b.width || b.top >= innerHeight || a.bottom < 0 || a.top >= innerHeight) return;
    const clone = source.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    const carrier = document.createElement('span');
    carrier.className = 'join-flight';
    Object.assign(carrier.style, {width:a.width+'px', height:a.height+'px', left:a.left+'px', top:a.top+'px'});
    carrier.append(clone);
    document.body.append(carrier);
    const x = b.left - a.left + (b.width - a.width)/2, y = b.top - a.top + (b.height - a.height)/2;
    const middle = Math.abs(y) > Math.abs(x) ? [x*.5+30, y*.5] : [x*.5, y*.5-40];
    const animation = carrier.animate([
      {transform:'translate(0,0) scale(.8)',opacity:0},
      {opacity:1,offset:.12},
      {transform:'translate('+middle[0]+'px,'+middle[1]+'px) scale(.73)',offset:.5},
      {transform:'translate('+x+'px,'+y+'px) scale('+b.width/a.width+')',opacity:1}
    ], {duration:530,delay,easing:'cubic-bezier(.22,.62,.46,1)',fill:'backwards'});
    flights.add(animation);
    animation.onfinish = animation.oncancel = () => {carrier.remove(); flights.delete(animation);};
  }
  // При прокрутке координаты меняются. Дожидаемся остановки перед первой иллюстрацией.
  let auto = !motion.matches, visible = false, firstView = true;
  let clock, entrance;
  function showPairs() {
    clearTimeout(entrance);
    if (!firstView || !auto || !visible || document.hidden) return;
    entrance = setTimeout(() => {
      if (board.dataset.mode !== 'inner') return;
      firstView = false;
      const [anya, ilya] = board.querySelectorAll('.join-pairs svg');
      const rows = table.tBodies[0].rows;
      [anya, anya, ilya].forEach((face, i) => linkRow(face, rows[i].querySelector('svg'), i*260));
    }, 240);
  }
  function stopFlights() {
    clearTimeout(entrance);
    for (const flight of flights) flight.cancel();
  }

  function setClock() {
    if (clock) clock.cancel();
    play.dataset.auto = String(auto);
    play.title = auto ? 'Остановить показ' : 'Показывать по очереди';
    play.setAttribute('aria-label', play.title);
    $('#explain').setAttribute('aria-live', auto ? 'off' : 'polite');
    if (!auto || document.hidden || !visible) return;
    clock = $('.join-clock').animate([{strokeDashoffset:1},{strokeDashoffset:0}], {duration:7000});
    clock.onfinish = () => {
      if (!auto || !visible || document.hidden) return;
      const i = tabs.findIndex(t => t.dataset.join === board.dataset.mode);
      show(tabs[(i+1) % tabs.length].dataset.join);
    };
  }
  function show(key) {
    const mode = modes[key], before = modes[board.dataset.mode];
    firstView = false;
    stopFlights();
    board.dataset.mode = key;
    setClock();
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.join === key));
    for (const side of ['left','right']) {
      const button = $('[data-side="' + side + '"]');
      button.setAttribute('aria-pressed', String(mode[side]));
    }
    nina.hidden = !mode.left;
    guest.hidden = !mode.right;
    const n = table.querySelectorAll('tbody tr:not([hidden])').length;
    $('#joinCount').textContent = n + (n === 5 ? ' строк' : ' строки');
    $('#explain b').textContent = mode.title;
    $('#explain p').textContent = mode.note;
    if (mode.left && !before.left) linkRow($('.join-client .join-face>svg'), nina.querySelector('svg'));
    if (mode.right && !before.right) linkRow($('.join-order .join-face>svg'), guest.querySelector('svg'), mode.left && !before.left ? 100 : 0);
    if (!motion.matches && mode !== before && play.animate) {
      $('#explain').animate([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}], {duration:290});
    }
  }
  for (const tab of tabs) {
    tab.disabled = false;
    tab.insertAdjacentHTML('afterbegin', glyph(modes[tab.dataset.join]));
    tab.onclick = () => { auto = false; show(tab.dataset.join); };
  }
  for (const button of board.querySelectorAll('[data-side]')) {
    button.disabled = false;
    button.onclick = () => {
      auto = false;
      const {left, right} = modes[board.dataset.mode];
      const addClient = button.dataset.side === 'left' ? !left : left;
      const addOrder = button.dataset.side === 'right' ? !right : right;
      show(addClient ? (addOrder ? 'full' : 'left') : (addOrder ? 'right' : 'inner'));
    };
  }
  board.classList.remove('join-static');
  $('.join-hint').hidden = false;
  if (typeof play.animate !== 'function') { auto = false; return; }
  play.hidden = false;
  play.onclick = () => {
    auto = !auto;
    if (!auto) stopFlights();
    setClock();
  };
  motion.addEventListener('change', () => { if (motion.matches) { auto = false; stopFlights(); setClock(); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFlights();
    else showPairs();
    setClock();
  });
  window.addEventListener('scroll', () => {
    stopFlights();
    if (firstView) showPairs();
  }, {passive:true});
  window.addEventListener('resize', stopFlights);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .55;
      if (!visible) stopFlights();
      else showPairs();
      setClock();
    }, {threshold:[.55],rootMargin:'-65px 0px 0px'});
    observer.observe($('.join-sets'));
  } else visible = true;
  setClock();
})();
