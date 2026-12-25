/* Единый выбор маршрута на главной, в оглавлении и в уроках. */
(() => {
  'use strict';
  const key = 'a101-route';
  const read = () => {
    try { return localStorage.getItem(key) === 'core'; }
    catch (e) { return false; }
  };
  let core = read();
  const refresh = () => {
    document.querySelectorAll('[data-route-toggle]').forEach(c => { c.checked = core; });
    document.querySelectorAll('[data-all-text]').forEach(el => {
      el.textContent = core ? el.dataset.coreText : el.dataset.allText;
    });
    window.dispatchEvent(new Event('a101-route-change'));
  };
  document.addEventListener('change', e => {
    if (!e.target.matches('[data-route-toggle]')) return;
    core = e.target.checked;
    try { localStorage.setItem(key, core ? 'core' : 'all'); } catch (e) { /* только эта вкладка */ }
    refresh();
  });
  const sync = () => {
    if (read() === core) return;
    core = read();
    refresh();
  };
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  window.addEventListener('storage', e => { if (!e.key || e.key === key) sync(); });
  window.A101.route = { get core() { return core; }, refresh };
})();
