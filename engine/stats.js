// Optional course counters. No storage keys from progress, sign-in or the survey.
(() => {
  'use strict';
  const script = document.currentScript;
  const { statsLesson:lesson, stats:screen } = script.dataset;
  const settings = screen === 'settings';
  const choiceKey = 'a101-stats-choice-v1', monthKey = 'a101-stats-month-v1';
  const endpoint = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-stats';
  const publicKey = 'sb_publishable_Klr60-wTArwiXvKv_U7ZAA_an0JSpQl';
  const live = location.origin === 'https://cosmiksoul.github.io' &&
    location.pathname.startsWith('/analytics-101/') && window.top === window;
  if (!live) return;

  const readChoice = () => {
    try { return localStorage.getItem(choiceKey); } catch { return 'blocked'; }
  };
  const enabled = () => readChoice() === 'on';
  function send(payload) {
    if (!enabled()) return;
    fetch(endpoint, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
      cache:'no-store', keepalive:true,
      headers:{'Content-Type':'application/json', apikey:publicKey},
      body:JSON.stringify(payload)
    }).catch(() => {});
  }
  if (screen === 'signup') {
    // The form only signals successful creation. Never inspect the account or session.
    window.addEventListener('a101-signup', () => send({metrics:['signup']}));
    return;
  }
  let panel = document.getElementById('statsChoice');
  if (screen === 'ask' && !panel) {
    panel = document.createElement('aside');
    panel.id = 'statsChoice';
    panel.setAttribute('aria-label', 'Добровольная статистика');
    panel.hidden = true;
    panel.innerHTML = `<div class="stats-inner">
      <div>Можно считать посещения, регистрации и то, как часто читатели открывают уроки,
        доходят до конца страницы и отмечают урок пройденным? <a href="privacy.html#statistics">О статистике в Supabase</a></div>
      <div class="stats-buttons"><button type="button" data-choice="on">Разрешить</button>
        <button type="button" data-choice="off">Отказаться</button></div>
    </div>`;
    document.querySelector('course-nav')?.after(panel);
  }
  function display() {
    if (!panel) return;
    const value = readChoice();
    if (!settings) {
      panel.hidden = value !== null;
      return;
    }
    const on = value === 'on', blocked = value === 'blocked';
    panel.hidden = false;
    panel.querySelector('[data-choice="on"]').hidden = on || blocked;
    panel.querySelector('[data-choice="off"]').hidden = value === 'off' || blocked;
    panel.querySelector('[data-choice="off"]').textContent = on ? 'Отключить' : 'Отказаться';
    panel.querySelector('[role=status]').textContent = blocked ? 'Хранилище недоступно. Статистика выключена.'
      : on ? 'Статистика включена в этом браузере.' : 'Статистика выключена в этом браузере.';
  }

  // Local deduplication. Never replay previous lessons, even on first opt-in.
  // Reserve before sending. A lost response must not trigger a duplicate count.
  const bits = {open:1, end:2, done:4};
  function count(action) {
    if (settings || document.visibilityState !== 'visible' || !enabled()) return;
    const record = () => {
      if (!enabled()) return;
      const today = new Date().toISOString().slice(0, 10);
      let state = JSON.parse(localStorage.getItem(monthKey) || 'null');
      const metrics = [];
      // Keep the first opening across months. Existing lesson bits predate this flag.
      if (state && state.started === undefined) state.started = Object.keys(state.lessons || {}).length > 0;
      if (state?.date?.slice(0, 7) !== today.slice(0, 7)) {
        state = {date:'', lessons:{}, started:state?.started === true};
        metrics.push('month');
      }
      if (state.date !== today) {
        state.date = today;
        metrics.push('day');
      }
      const payload = {metrics};
      if (lesson) {
        const before = state.lessons[lesson] || 0;
        const after = before | bits.open | (bits[action] || 0);
        if (before !== after) {
          payload.lesson = lesson;
          state.lessons[lesson] = after;
          if (!(before & bits.open)) {
            metrics.push('open');
            const n = Object.keys(state.lessons).length;
            if ([1, 3, 5, 10, 20, 50].includes(n)) metrics.push('reach' + n);
            if (!state.started) {
              metrics.push('start');
              state.started = true;
            }
          }
          if (action !== 'open') metrics.push(action);
        }
      }
      if (!metrics.length || !enabled()) return;
      localStorage.setItem(monthKey, JSON.stringify(state));
      send(payload);
    };
    try {
      if (navigator.locks) navigator.locks.request('a101-stats', record).catch(() => {});
      else record();
    } catch { /* No storage or network access. The textbook still works. */ }
  }

  let observer;
  const last = lesson && document.querySelector('.end-actions [data-done]');
  function update() {
    display();
    observer?.disconnect();
    if (settings || !enabled() || document.visibilityState !== 'visible') return;
    count('open');
    if (last && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) {
          count('end');
          observer.disconnect();
        }
      }, {threshold:0.5});
      observer.observe(last);
    }
  }

  panel?.addEventListener('click', event => {
    const button = event.target.closest('button[data-choice]');
    if (!button || !event.isTrusted) return;
    try {
      const value = button.dataset.choice;
      localStorage.setItem(choiceKey, value);
      if (value === 'on') window.dispatchEvent(new Event('a101-stats-allowed'));
      if (value === 'off') localStorage.removeItem(monthKey);
    } catch {
      // If the quota is exhausted, removing consent must still work.
      try { localStorage.removeItem(choiceKey); } catch { /* blocked storage */ }
      if (settings) panel.querySelector('[role=status]').textContent =
        'Не удалось сохранить выбор. Проверьте настройки хранения данных в браузере.';
      else panel.hidden = true;
      return;
    }
    update();
    if (settings) panel.querySelector('[role=status]').focus();
  });
  // Only an explicit positive action on this lesson. An import or a cloud
  // update can change the same button without the reader ever clicking it.
  if (lesson) {
    window.addEventListener('click', e => {
      if (e.isTrusted && e.target.closest('[data-done="' + lesson + '"][aria-pressed=true]')) count('done');
    });
    window.addEventListener('change', e => {
      if (e.isTrusted && e.target.matches('#prog input[data-page="' + lesson + '"]:checked')) count('done');
    });
  }
  window.addEventListener('storage', e => {
    if (e.key === choiceKey || e.key === null) update();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) update(); });
  document.addEventListener('visibilitychange', update);
  update();
})();
