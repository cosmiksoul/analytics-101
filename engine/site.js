/* Аналитика 101: отметки «пройдено» на главной и в оглавлении, переключение модулей в оглавлении, боковина на телефоне.
   Отметки — массив id страниц в localStorage под ключом из course.json; тот же ключ читает движок страниц. */
(() => {
  'use strict';
  const KEY = (window.A101 || {}).storageKey || 'a101-done';
  const $ = id => document.getElementById(id);
  const load = () => {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return new Set(Array.isArray(v) ? v : []); }
    catch (e) { return new Set(); }
  };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch (e) { /* хранилище недоступно */ } };
  let done = load();
  const route = window.A101.route;
  const optional = new Set(window.A101.optional);
  const onRoute = id => !route?.core || !optional.has(id);

  // Счётчики: data-pages — id страниц через пробел, data-fmt — шаблон с {n} и {t}; полоса — .bar с data-pages.
  const render = () => {
    document.querySelectorAll('input[data-page]').forEach(c => {
      c.checked = done.has(c.dataset.page);
      c.closest('li').classList.toggle('done', c.checked);
    });
    document.querySelectorAll('[data-pages]').forEach(el => {
      const ids = el.dataset.pages.split(' ').filter(onRoute);
      const n = ids.filter(id => done.has(id)).length;
      if (el.classList.contains('bar')) { el.firstElementChild.style.width = `${(100 * n / (ids.length || 1)).toFixed(1)}%`; return; }
      if (el.dataset.hideZero !== undefined) el.hidden = n === 0;
      const empty = route?.core ? el.dataset.coreEmpty || el.dataset.empty : el.dataset.empty;
      el.textContent = !n && empty ? empty : (el.dataset.fmt || '{n} из {t}').replace('{n}', n).replace('{t}', ids.length);
      el.classList.toggle('full', n > 0 && n === ids.length);
    });
  };

  document.addEventListener('change', e => {
    const c = e.target.closest('input[data-page]');
    if (!c) return;
    done = load();
    if (c.checked) done.add(c.dataset.page); else done.delete(c.dataset.page);
    save(done);
    render();
  });
  window.addEventListener('storage', e => { if (e.key === KEY) { done = load(); render(); } });

  // Закладки (a101-marks): звёздочки у страниц в оглавлении и список в боковине. Названия берём из строк оглавления.
  const MARKS = 'a101-marks';
  const marks = () => { try { const v = JSON.parse(localStorage.getItem(MARKS) || '[]'); return new Set(Array.isArray(v) ? v : []); } catch (e) { return new Set(); } };
  const renderMarks = () => {
    const m = marks();
    document.querySelectorAll('[data-mark]').forEach(b => { const on = m.has(b.dataset.mark); b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; b.setAttribute('aria-label', on ? 'Убрать из закладок' : 'В закладки'); });
    document.querySelectorAll('.side-marks').forEach(box => {
      const mod = box.closest('.side-mod');
      const rows = [...document.querySelectorAll(`#m-${mod.dataset.mod} .lesson`)].filter(li => m.has(li.querySelector('input[data-page]').dataset.page));
      box.hidden = rows.length === 0;
      box.querySelector('ul').innerHTML = rows.map(li => { const a = li.querySelector('.lt'); return `<li><a href="${a.getAttribute('href')}"><b class="n">${li.querySelector('.pn').textContent}</b>${a.textContent}</a></li>`; }).join('');
    });
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mark]'); if (!b) return;
    const m = marks(); if (m.has(b.dataset.mark)) m.delete(b.dataset.mark); else m.add(b.dataset.mark);
    try { localStorage.setItem(MARKS, JSON.stringify([...m])); } catch (err) { /* хранилище недоступно */ }
    renderMarks();
  });
  window.addEventListener('storage', e => { if (e.key === MARKS) renderMarks(); });
  renderMarks();

  // Поиск по программе и справочникам.
  const fold = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[\s‑–—-]+/g, ' ').trim();
  const matches = (text, query) => query.split(' ').every(word => text.includes(word));
  const program = $('program');
  if (program) {
    const subjects = [...program.querySelectorAll('.subject')];
    const chapters = [...program.querySelectorAll('.unit')];
    const links = [...program.querySelectorAll('[data-lesson]')];
    const query = $('programQuery'), favorite = $('favorites'), resume = $('resume');
    const key = 'a101-program';
    const title = document.querySelector('.openingText h1');
    const lead = document.querySelector('.openingText p');
    const defaultTitle = title.innerHTML, defaultLead = lead.textContent;
    $('showFull').onclick = () => {
      const toggle = program.querySelector('[data-route-toggle]');
      if (toggle.checked) toggle.click();
      toggle.focus({preventScroll:true});
    };
    const expand = $('allChapters');
    const showExpansion = () => {
      const open = subjects.filter(s => s.open);
      expand.checked = open.length === subjects.length;
      expand.closest('label').hidden = !open.length || initial !== null;
    };
    expand.onchange = () => { for (const mod of subjects) mod.open = expand.checked; };
    for (const mod of subjects) mod.addEventListener('toggle', showExpansion);
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey &&
          !e.target.closest('input,textarea,select,dialog,[contenteditable]') && !$('progress').open) {
        e.preventDefault();
        query.focus();
        query.select();
      }
    });
    const labels = new Map(links.map(a => {
      const mod = a.closest('.subject'), unit = a.closest('.unit');
      const label = fold([mod.dataset.label, mod.dataset.key, mod.querySelector('strong').textContent,
        unit.querySelector('.unit-name').textContent, a.querySelector('.lesson-num').textContent,
        a.querySelector('.lesson-name').firstChild.textContent].join(' '));
      const terms = JSON.parse(a.dataset.terms).map(([name, en, anchor]) => ({
        name, anchor, text: label + ' ' + fold(name + ' ' + en)
      }));
      return [a, {label, terms, file: a.getAttribute('href')}];
    }));
    let initial = null;
    const expanded = () => [...program.querySelectorAll('details[open]')].map(d => d.id);
    const restore = ids => program.querySelectorAll('details').forEach(d => { d.open = ids.includes(d.id); });
    const inFavorites = () => favorite.getAttribute('aria-pressed') === 'true';
    const updateButton = mod => {
      const open = !mod.querySelector('.unit:not([hidden]):not([open])');
      const b = mod.querySelector('.open-units');
      b.textContent = open ? 'Свернуть главы' : 'Все уроки';
      b.hidden = initial !== null;
    };
    const filter = () => {
      const words = fold(query.value), only = inFavorites(), saved = marks();
      const filtering = !!words || only;
      if (filtering && !initial) initial = expanded();
      if (!filtering && initial) { restore(initial); initial = null; }
      let n = 0;
      for (const [a, {label, terms, file}] of labels) {
        const titleHit = matches(label, words);
        const term = titleHit ? null : terms.find(t => matches(t.text, words));
        const keep = (only ? saved.has(a.dataset.lesson) : onRoute(a.dataset.lesson)) && (titleHit || !!term);
        a.querySelector('.term-hit')?.remove();
        if (term && keep) {
          const hint = document.createElement('span');
          hint.className = 'term-hit';
          hint.textContent = 'К термину «' + term.name + '»';
          a.querySelector('.lesson-name').append(hint);
        }
        a.setAttribute('href', term && keep ? file + '#term-' + term.anchor : file);
        a.parentElement.hidden = !keep;
        if (keep) n++;
      }
      for (const item of [...chapters, ...subjects]) {
        item.hidden = !item.querySelector('li:not([hidden])');
        if (filtering) item.open = !item.hidden;
      }
      subjects.forEach(updateButton);
      showExpansion();
      program.querySelector('.route-info').hidden = !route.core;
      program.classList.toggle('searching', filtering);
      program.classList.toggle('show-bookmarks', only);
      $('searchInfo').hidden = !filtering;
      const hint = !route.core ? '' : only ? ' · Включая уроки на выбор' : ' · Поиск по основному маршруту';
      $('foundLessons').textContent = n ? 'Найдено уроков — ' + n + hint :
        'Уроков не найдено. ' + (route.core && !only ? 'Отключите основной маршрут, чтобы искать по всему курсу.' : 'Попробуйте другое название.');
    };
    const syncHome = () => {
      const saved = marks();
      const count = links.filter(a => saved.has(a.dataset.lesson)).length;
      favorite.hidden = count === 0;
      favorite.textContent = 'Закладки (' + count + ')';
      if (!count) favorite.setAttribute('aria-pressed', 'false');
      for (const a of links) {
        a.classList.toggle('finished', done.has(a.dataset.lesson));
        a.classList.toggle('saved', saved.has(a.dataset.lesson));
      }
      // Названия и адреса берём из текущей программы. Не показываем устаревшие ссылки.
      let last;
      try { last = JSON.parse(localStorage.getItem('a101-last')); } catch (e) { /* нет данных */ }
      const target = last && links.find(a => labels.get(a).file === last.file + '.html');
      const sections = target && window.A101.catalog[target.dataset.lesson].sections;
      const section = sections && typeof last.section === 'string' && Object.hasOwn(sections, last.section) ? last.section : '';
      $('restart').hidden = !section;
      document.body.classList.toggle('return', !!target);
      document.querySelector('.resume-meta').hidden = !target;
      let pathKey;
      try { pathKey = JSON.parse(localStorage.getItem('a101-path')); } catch { /* без маршрута */ }
      $('routeTitle').textContent = Object.hasOwn(window.A101.studyStages, pathKey) ? 'Мой маршрут' : 'Собрать маршрут';
      if (target) {
        const label = target.closest('.subject').querySelector('strong').textContent;
        const path = typeof last.path === 'string' && Object.hasOwn(window.A101.studyStages, last.path) ? last.path : '';
        const file = labels.get(target).file + (path ? '?path=' + path : '');
        $('restart').href = file;
        resume.href = file + (section ? '#' + section : '');
        const name = target.querySelector('.lesson-name').firstChild.textContent;
        const num = target.querySelector('.lesson-num').textContent;
        $('resumeMeta').textContent = label + ' · Урок ' + num;
        title.textContent = name;
        title.classList.toggle('long-title', name.length > 26);
        lead.textContent = section ? 'Продолжите с раздела «' + sections[section] + '».'
          : 'Глава «' + target.closest('.unit').querySelector('.unit-name').textContent + '» · '
            + target.querySelector('.lesson-time').textContent;
        resume.setAttribute('aria-label', 'Продолжить урок ' + num + ' «' + name + '»');
      } else {
        title.innerHTML = defaultTitle;
        lead.textContent = defaultLead;
        title.classList.remove('long-title');
      }
      resume.hidden = !target;
      $('start').hidden = !!target;
      filter();
    };
    for (const mod of subjects) {
      mod.querySelector('.open-units').addEventListener('click', () => {
        const open = !!mod.querySelector('.unit:not([hidden]):not([open])');
        mod.querySelectorAll('.unit:not([hidden])').forEach(d => { d.open = open; });
        updateButton(mod);
      });
      mod.addEventListener('toggle', e => {
        if (e.target.classList.contains('unit')) updateButton(mod);
      }, true);
    }
    query.addEventListener('input', filter);
    favorite.addEventListener('click', () => { favorite.setAttribute('aria-pressed', String(!inFavorites())); filter(); });
    $('clearProgram').addEventListener('click', () => {
      query.value = '';
      favorite.setAttribute('aria-pressed', 'false');
      filter();
      query.focus();
    });
    try {
      const state = JSON.parse(sessionStorage.getItem(key));
      if (state && Array.isArray(state.ids)) {
        restore(state.ids);
        query.value = state.query || '';
        favorite.setAttribute('aria-pressed', String(!!state.saved));
      }
    } catch (e) { /* браузер запретил хранение */ }
    window.addEventListener('pagehide', () => {
      try { sessionStorage.setItem(key, JSON.stringify({ids: initial || expanded(), query: query.value, saved: inFavorites()})); }
      catch (e) { /* состояние останется до ухода со страницы */ }
    });
    for (const button of document.querySelectorAll('[data-join]')) {
      button.onclick = () => {
        for (const other of document.querySelectorAll('[data-join]')) other.setAttribute('aria-pressed', String(other === button));
        const left = button.dataset.join === 'left';
        $('nina').hidden = !left;
        $('explain').textContent = left
          ? 'LEFT JOIN сохраняет всех клиентов. У Нины нет заказов, поэтому в двух полях стоит NULL.'
          : 'INNER JOIN оставляет только клиентов с заказами. Аня попала в отчёт дважды, по строке на каждый заказ.';
      };
    }
    $('programTools').hidden = false;
    const reload = () => { done = load(); syncHome(); render(); };
    window.addEventListener('a101-route-change', syncHome);
    window.addEventListener('a101-progress-change', reload);
    window.addEventListener('pageshow', e => { if (e.persisted) reload(); });
    window.addEventListener('storage', e => { if (!e.key || [MARKS, KEY, 'a101-last', 'a101-path'].includes(e.key)) reload(); });
  }

  const find = $('guideQuery');
  if (find) {
    const chapter = $('chapter'), clear = $('clearGuide');
    const letters = new Map([...document.querySelectorAll('.letters a')].map(a => [a.hash.slice(1), a]));
    const groups = [...document.querySelectorAll('.group')].map(group => ({
      group, entries: [...group.querySelectorAll('.entry')].map(entry => ({
        entry, more: entry.querySelector('.uses'),
        variants: [...entry.querySelectorAll('.variant')].map(row => ({
          row, origins: [...row.querySelectorAll('.origin')],
          text: fold([group.querySelector('h2').textContent, entry.querySelector('h3').textContent,
            row.querySelector('p')?.textContent || '', row.querySelector('.translation')?.textContent || ''].join(' '))
        }))
      }))
    }));
    const filter = () => {
      const words = fold(find.value), active = !!words || !!chapter.value;
      let total = 0;
      for (const {group, entries} of groups) {
        let count = 0;
        for (const {entry, more, variants} of entries) {
          let hit = false, n = 0;
          for (const {row, origins, text} of variants) {
            let visible = false;
            for (const a of origins) {
              const show = (!chapter.value || a.dataset.chapter === chapter.value)
                && (!words || matches(text + ' ' + fold(a.textContent), words));
              a.hidden = !show;
              if (show) { visible = true; n++; }
            }
            row.hidden = !visible;
            if (visible) hit = true;
          }
          if (more) {
            more.open = active && hit;
            more.querySelector('summary span').textContent = '(' + n + ')';
          }
          entry.hidden = !hit;
          if (hit) count++;
        }
        total += count;
        group.hidden = !count;
        if (letters.has(group.id)) letters.get(group.id).hidden = !count;
      }
      $('found').textContent = total;
      $('noEntries').hidden = !!total;
      clear.hidden = !active;
    };
    const change = () => {
      filter();
      const url = new URL(location.href);
      url.hash = '';
      for (const [key, val] of [['q', find.value], ['chapter', chapter.value]]) {
        if (val) url.searchParams.set(key, val); else url.searchParams.delete(key);
      }
      try { history.replaceState(null, '', url.href); } catch (e) { /* локальная копия */ }
      if ($('filters').getBoundingClientRect().top < 60) $('filters').scrollIntoView();
    };
    const params = new URLSearchParams(location.search);
    if (params.has('q')) find.value = params.get('q');
    const n = params.get('chapter');
    if ([...chapter.options].some(o => o.value === n)) chapter.value = n;
    find.addEventListener('input', change);
    chapter.addEventListener('change', change);
    clear.addEventListener('click', () => { find.value = chapter.value = ''; change(); find.focus(); });
    if (find.value || chapter.value) filter();
  }

  // Боковина на узком экране: кнопка «Содержание», затемнение, Escape — как на страницах курса.
  const side = $('side'), scrim = $('scrim'), menuBtn = $('menuBtn');
  const closeSide = () => {
    if (!side) return;
    side.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (scrim) scrim.hidden = true;
  };
  if (side && menuBtn) {
    menuBtn.addEventListener('click', () => { side.classList.add('open'); menuBtn.setAttribute('aria-expanded', 'true'); if (scrim) scrim.hidden = false; });
    side.addEventListener('click', e => { if (e.target.closest('a')) closeSide(); });
    if (scrim) scrim.addEventListener('click', closeSide);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSide(); });
  }

  // Оглавление: виден один модуль и его темы в боковине. Ссылки #da и #da-03 ведут на модуль и тему, а id у секций
  // m-da и t-da-03, чтобы браузер сам не прокручивал к скрытому блоку: прокрутку делает show().
  const mods = [...document.querySelectorAll('section.mod')];
  if (mods.length) {
    const crumbs = $('crumbs');
    const compactKey = 'a101-compact';
    const toggles = [...document.querySelectorAll('.compact-toggle')];
    const compact = on => {
      document.querySelector('.course').classList.toggle('compact', on);
      toggles.forEach(c => { c.checked = on; });
    };
    try { compact(localStorage.getItem(compactKey) === '1'); } catch (e) { /* стандартный вид */ }
    toggles.forEach(c => c.addEventListener('change', () => {
      compact(c.checked);
      try { localStorage.setItem(compactKey, c.checked ? '1' : '0'); } catch (e) { /* до закрытия страницы */ }
    }));
    const updateTopics = () => {
      for (const mod of mods) {
        const alert = mod.querySelector('.route-alert');
        if (alert) alert.hidden = true;
        for (const topic of mod.querySelectorAll('.topic')) {
          const lessons = topic.querySelectorAll('.lesson');
          if (!lessons.length) continue;
          for (const li of lessons) li.hidden = !onRoute(li.querySelector('[data-page]').dataset.page);
          const first = topic.querySelector('.lesson:not([hidden]) .lt');
          topic.hidden = !first;
          if (first) topic.querySelector('.th').href = first.getAttribute('href');
          const hash = topic.id.slice(2);
          document.querySelector('.side-mod .toc a[href="#' + hash + '"]').closest('li').hidden = !first;
          if (!first && location.hash === '#' + hash) {
            alert.textContent = 'В главе «' + topic.querySelector('.th').textContent
              + '» все уроки на выбор. Чтобы их увидеть, отключите основной маршрут.';
            alert.hidden = false;
          }
        }
      }
    };
    window.addEventListener('a101-route-change', () => {
      const current = $('t-' + location.hash.slice(1));
      const wasHidden = current?.hidden;
      updateTopics();
      if (wasHidden && !current.hidden) current.scrollIntoView();
    });
    window.addEventListener('pageshow', e => {
      if (e.persisted) { done = load(); render(); renderMarks(); }
    });
    const show = () => {
      const h = location.hash.slice(1);
      const mod = mods.find(m => m.dataset.mod === h.split('-')[0]) || mods[0];
      const key = mod.dataset.mod;
      mods.forEach(m => { m.hidden = m !== mod; });
      document.querySelectorAll('.side-mod').forEach(s => { s.hidden = s.dataset.mod !== key; });
      document.querySelectorAll('.blocks a').forEach(a => {
        a.classList.toggle('on', a.dataset.mod === key);
        if (a.dataset.mod === key) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      if (crumbs) crumbs.textContent = `Оглавление · ${mod.dataset.name}`;
      const topic = $(`t-${h}`);
      updateTopics();
      if (topic && !topic.hidden) topic.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', show);
    window.addEventListener('load', () => { if ($(`t-${location.hash.slice(1)}`)) show(); });
    show();
  }
  // Главная: превью сцены 3.2 рядом с примером страницы. Шаги идут по кругу, вид шага задаёт CSS по data-k;
  // крутится, только пока блок на экране, при prefers-reduced-motion стоит на INNER JOIN.
  const vn = $('vennDemo');
  if (vn) {
    const STEPS = [
      ['ключ customer_id', 'Ключи раскладываются по кругам', 'Общих ключей три: 105, 106 и 114. У клиента 106 три заказа, а ключ в круге один', '—', '—'],
      ['INNER JOIN', 'Пересечение: только пары', 'В круге три ключа, а строк пять: клиент 106 размножился на три заказа', '5', '0'],
      ['LEFT JOIN', 'Весь левый круг', 'Клиенты 110 и 116 без заказов остаются в результате, вместо заказа — NULL', '7', '2'],
      ['RIGHT JOIN', 'Весь правый круг', 'Зеркало левого: заказы клиентов 108 и 111 остаются, вместо клиента — NULL', '7', '2'],
      ['FULL JOIN', 'Оба круга', 'Девять строк: пять пар, два клиента без заказов и два заказа без клиента', '9', '4'],
    ];
    const el = { kind: $('vnKind'), title: $('vnTitle'), note: $('vnNote'), rows: $('vnRows'), nul: $('vnNull') };
    const show = k => {
      const s = STEPS[k];
      vn.dataset.k = String(k);
      el.kind.textContent = s[0]; el.title.textContent = s[1]; el.note.textContent = s[2]; el.rows.textContent = s[3]; el.nul.textContent = s[4];
    };
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) show(1);
    else {
      let k = 0, timer = null;
      const start = () => { if (!timer) timer = setInterval(() => { k = (k + 1) % STEPS.length; show(k); }, 2800); };
      const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
      if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? start() : stop())), { threshold: .3 }).observe(vn);
      else start();
      document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (vn.getBoundingClientRect().top < innerHeight) start(); });
    }
  }

  window.addEventListener('a101-route-change', render);
  if (route) route.refresh();
  else render();
})();
