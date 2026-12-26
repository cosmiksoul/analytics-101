/* Course pages share an origin with other projects. Only forget keys owned by this course. */
(() => {
  const { storageKey, lessons, labs } = window.A101;
  const $ = id => document.getElementById(id);
  const dialog = $('clearDialog'), check = $('clearCheck'), confirm = $('clearConfirm');
  const cancel = $('clearCancel'), status = $('clearStatus'), error = $('clearError');
  const login = 'a101-cloud-v1', signal = 'a101-clear-browser-v1';
  const keys = new Set([
    storageKey, 'a101-marks', 'a101-last', 'a101-compact', 'a101-theme', 'a101-route', 'a101-survey-hidden',
    'a101-path', 'a101-path-starts', 'a101-path-positions', 'a101-practice', 'a101-notes',
    'a101-recent', 'a101-repeats', 'a101-guest-v1', 'a101-stats-choice-v1', 'a101-stats-month-v1', 'a101-badges-v1',
    ...Object.keys(lessons).map(id => id + '-answers'),
    ...labs.ltv.map(id => 'a101-ltv-ok-' + id),
    ...labs.sql.map(id => 'a101-sql-ok-' + id),
    ...Object.keys(labs.cases).map(id => 'a101-case-' + id),
    ...labs.investigations.map(id => 'a101-wb-done-' + id)
  ]);
  const owned = key => keys.has(key) || /^a101-device-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(key);
  const tabKeys = ['a101-context-link', 'a101-program', 'a101-practice-filters', 'a101-team-drafts'];

  function removeData() {
    // Don't turn an empty local profile into a sync operation. Detach first, under the sync lock.
    const local = localStorage, tab = sessionStorage;
    const stored = Object.keys(local).filter(owned);
    try {
      // A transient storage event lets other course tabs drop stale forms and per-tab state.
      try { local.setItem(signal, '1'); } catch { /* A full store can still be cleared. */ }
      local.removeItem(login);
      if (local.getItem(login) !== null) throw Error('session');
      window.dispatchEvent(new Event('a101-local-cleared'));
      for (const key of stored) local.removeItem(key);
      for (const key of tabKeys) tab.removeItem(key);
      if (Object.keys(local).some(owned) || tabKeys.some(k => tab.getItem(k) !== null)) throw Error('storage');
    } finally {
      local.removeItem(signal);
      window.dispatchEvent(new StorageEvent('storage', {key:null}));
    }
  }

  let busy = false;
  $('clearLocal').hidden = false;
  $('clearLocal').onclick = () => {
    status.textContent = error.textContent = '';
    check.checked = false;
    confirm.disabled = true;
    dialog.showModal();
  };
  check.onchange = () => { confirm.disabled = busy || !check.checked; };
  cancel.onclick = () => dialog.close();
  dialog.oncancel = e => { if (busy) e.preventDefault(); };
  dialog.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    if (busy || !check.checked || !dialog.open) return;
    busy = check.disabled = confirm.disabled = cancel.disabled = true;
    confirm.textContent = 'Удаляем…';
    try {
      if (navigator.locks) await navigator.locks.request('a101-course-sync', removeData);
      else removeData();
      dialog.close();
      status.textContent = 'Данные курса удалены из этого браузера.';
      status.focus();
    } catch {
      error.textContent = 'Не удалось очистить все данные. Проверьте доступ к хранилищу браузера и повторите попытку.';
    } finally {
      busy = check.disabled = cancel.disabled = false;
      check.checked = false;
      confirm.textContent = 'Удалить из браузера';
    }
  };
})();
