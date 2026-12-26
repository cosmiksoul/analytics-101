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
  const modes = [...document.querySelectorAll('[name=draftMode]')];
  let selected = 0, reset, mode = 'example';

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
    const request = mode === 'example'
      ? topic ? 'Хочу предложить пример для главы «' + topic.name + '» в модуле «' + mod.name + '».'
        : mod ? 'Хочу предложить пример для модуля «' + mod.name + '».'
        : book.value === 'all' ? 'Хочу предложить пример для всего учебника «Аналитика 101».'
        : 'Хочу предложить пример для «Аналитики 101».'
      : topic ? 'Хочу обсудить кураторство главы «' + topic.name + '» в модуле «' + mod.name + '».'
      : mod ? 'Хочу обсудить кураторство модуля «' + mod.name + '».'
      : book.value === 'all' ? 'Хочу помочь с кураторством всего учебника «Аналитика 101».'
      : 'Хочу обсудить кураторство в «Аналитике 101».';
    const greeting = 'Здравствуйте, Константин! ' + request;
    const text = greeting + (memo.value.trim() ? '\n\n' + memo.value.trim() : '');
    if (byId('greeting').textContent !== greeting) byId('greeting').textContent = greeting;
    const subject = (mode === 'example' ? 'Пример' : 'Кураторство') + ' · ' + (topic?.name || mod?.name || 'Аналитика 101');
    byId('openMail').href = byId('email').getAttribute('href') + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(text.replaceAll('\n', '\r\n'));
    return text;
  }

  function setMode(value) {
    mode = value === 'curator' ? 'curator' : 'example';
    modes.forEach(input => input.checked = input.value === mode);
    byId('draftHint').textContent = mode === 'example'
      ? 'Опишите частую ошибку и покажите на вымышленных данных, как её исправить.'
      : 'Выберите главу или модуль и напишите, чем готовы помочь. Объём работы согласуем в переписке.';
    memo.placeholder = mode === 'example' ? 'Например, где новички ошибаются и как это объяснить…' : 'Расскажите о своём опыте и интересующей теме…';
    draft();
  }

  function fillChapters(n) {
    const mod = modules.find(m => m.key === book.value);
    const options = (mod?.topics || []).map(t => new Option(Number(t.n) + '. ' + t.name, t.n));
    chapter.replaceChildren(new Option('Весь модуль', 'all'), ...options);
    chapter.value = options.some(o => o.value === n) ? n : 'all';
    byId('chapterLabel').hidden = chapter.disabled = !mod;
    draft();
  }

  // В ссылку попадают только проверенные ключи модуля и главы.
  function rememberChoice() {
    const url = new URL(location.href);
    url.search = '';
    if (modules.some(m => m.key === book.value)) {
      url.searchParams.set('module', book.value);
      url.searchParams.set('chapter', chapter.value);
    } else if (book.value === 'all') {
      url.searchParams.set('module', 'all');
    }
    history.replaceState(null, '', url);
  }

  function restoreChoice() {
    const current = new URLSearchParams(location.search);
    const key = current.get('module');
    book.value = modules.some(m => m.key === key) || key === 'all' ? key : '';
    fillChapters(current.get('chapter'));
    setMode(modes.find(input => input.checked)?.value);
  }

  book.onchange = () => { fillChapters(); rememberChoice(); };
  chapter.onchange = () => { draft(); rememberChoice(); };
  byId('resetChoice').onclick = () => { book.value = ''; fillChapters(); rememberChoice(); };
  modes.forEach(input => input.onchange = () => { if (input.checked) setMode(input.value); });
  document.querySelectorAll('[data-draft-mode]').forEach(link => {
    link.addEventListener('click', () => setMode(link.dataset.draftMode));
  });
  memo.oninput = draft;
  // При возврате браузер может восстановить поля уже после pageshow, без события input.
  window.addEventListener('pageshow', () => requestAnimationFrame(restoreChoice));
  window.addEventListener('popstate', () => requestAnimationFrame(restoreChoice));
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
