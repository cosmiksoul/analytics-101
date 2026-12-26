// Черновик живёт только на странице. Отправкой письма управляет почтовый клиент.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const {modules} = window.A101;
  const book = byId('book'), chapter = byId('chapter'), memo = byId('details');
  const copy = byId('copyText'), status = byId('status');
  const slides = [...byId('tip').querySelectorAll('.curator-tip')];
  const params = new URLSearchParams(location.search);
  const source = modules.find(m => m.key === params.get('module'));
  let selected = 0, reset;

  book.replaceChildren(new Option('Пока не выбран', ''),
    ...modules.map(m => new Option(m.name, m.key)), new Option('Весь учебник', 'all'));

  function resetCopy() {
    clearTimeout(reset);
    copy.querySelector('use').setAttribute('href', '#copy');
    copy.querySelector('span').textContent = 'Скопировать текст';
    status.textContent = '';
  }

  function draft() {
    resetCopy();
    const mod = modules.find(m => m.key === book.value);
    const topic = mod?.topics.find(t => t.n === chapter.value);
    const request = topic ? 'Хочу стать куратором главы «' + topic.name + '» в модуле «' + mod.name + '».'
      : mod ? 'Хочу обсудить кураторство модуля «' + mod.name + '».'
      : book.value === 'all' ? 'Хочу помочь с кураторством всего учебника «Аналитика 101».'
      : 'Хочу обсудить кураторство в «Аналитике 101».';
    const greeting = 'Здравствуйте, Константин! ' + request;
    const text = greeting + (memo.value.trim() ? '\n\n' + memo.value.trim() : '');
    if (byId('greeting').textContent !== greeting) byId('greeting').textContent = greeting;
    const subject = 'Кураторство · ' + (topic?.name || mod?.name || 'Аналитика 101');
    byId('openMail').href = byId('email').getAttribute('href') + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(text.replaceAll('\n', '\r\n'));
    return text;
  }

  function fillChapters(n) {
    const mod = modules.find(m => m.key === book.value);
    const options = (mod?.topics || []).map(t => new Option(Number(t.n) + '. ' + t.name, t.n));
    chapter.replaceChildren(new Option('Весь модуль', 'all'), ...options);
    chapter.value = options.some(o => o.value === n) ? n : 'all';
    byId('chapterLabel').hidden = chapter.disabled = !mod;
    draft();
  }

  // В истории страницы нужны только ключи выбора. Личный текст остаётся в поле ввода.
  function rememberChoice() {
    const curator = {module:book.value, chapter:chapter.value};
    history.replaceState({...history.state, curator}, '');
  }

  function restoreChoice() {
    const saved = history.state?.curator;
    book.value = saved?.module ?? source?.key ?? '';
    fillChapters(saved?.chapter ?? params.get('chapter'));
  }

  book.onchange = () => { fillChapters(); rememberChoice(); };
  chapter.onchange = () => { draft(); rememberChoice(); };
  memo.oninput = draft;
  // При возврате браузер может восстановить поля уже после pageshow, без события input.
  window.addEventListener('pageshow', () => requestAnimationFrame(restoreChoice));
  window.addEventListener('popstate', () => {
    if (history.state?.curator) requestAnimationFrame(restoreChoice);
    else rememberChoice();
  });
  byId('openMail').onclick = draft;
  copy.onclick = async () => {
    const text = draft();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.append(area);
      area.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* браузер запретил копирование */ }
      area.remove();
      copy.focus({preventScroll:true});
      if (!copied) {
        status.textContent = 'Выделите текст черновика и скопируйте вручную.';
        return;
      }
    }
    copy.querySelector('use').setAttribute('href', '#check');
    copy.querySelector('span').textContent = 'Текст скопирован';
    status.textContent = 'Можно вставить в сообщение.';
    clearTimeout(reset);
    reset = setTimeout(resetCopy, 3200);
  };

  function show(index) {
    selected = (index + slides.length) % slides.length;
    byId('counter').textContent = (selected + 1) + ' из ' + slides.length;
    slides.forEach((card, i) => {
      card.inert = i !== selected;
      card.setAttribute('aria-hidden', String(i !== selected));
    });
  }

  byId('prev').onclick = () => show(selected - 1);
  byId('next').onclick = () => show(selected + 1);
  const sample = document.querySelector('.sample');
  sample.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    show(selected + (e.key === 'ArrowRight' ? 1 : -1));
  });
  let start;
  sample.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  sample.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0], dx = end.clientX - start.clientX, dy = end.clientY - start.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) / 2) show(selected + (dx < 0 ? 1 : -1));
    start = null;
  }, {passive:true});

  restoreChoice();
  show(Math.max(0, slides.findIndex(s => s.dataset.module === source?.key)));
  sample.querySelector('.controls').hidden = slides.length < 2;
  document.querySelector('.draft').hidden = false;
})();
