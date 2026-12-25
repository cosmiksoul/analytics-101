/* Общие элементы учебных разделов. Пройденные уроки и задания хранятся отдельно. */
(() => {
  'use strict';
  const { lessons, modules, storageKey } = window.A101;
  const $ = id => document.getElementById(id);
  const esc = text => String(text).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch {
      $('studyNotice').hidden = false;
      return false;
    }
  }
  function ids(key = storageKey) {
    const list = read(key, []);
    return new Set(Array.isArray(list) ? list : []);
  }
  const count = (n, variants = ['урок', 'урока', 'уроков']) =>
    n + ' ' + variants[n % 100 >= 11 && n % 100 <= 14 ? 2 : n % 10 === 1 ? 0 : [2,3,4].includes(n % 10) ? 1 : 2];
  const duration = m => (m >= 60 ? Math.floor(m / 60) + ' ч' : '') + (m % 60 ? ' ' + m % 60 + ' мин' : m ? '' : '0 мин');
  const label = p => modules[p.module] + ' ' + p.num;
  function subjects(module, topic, active = Object.values(lessons)) {
    const mod = module.value, unit = topic.value;
    const available = new Set(active.map(p => p.module));
    module.replaceChildren(new Option('Все модули', ''));
    for (const [k,v] of Object.entries(modules)) if (available.has(k)) module.add(new Option(v,k));
    if (available.has(mod)) module.value = mod;
    const topics = new Map(active.filter(p => !module.value || p.module === module.value).map(p => [p.topic,p]));
    topic.replaceChildren(new Option('Все главы', ''));
    for (const [k,p] of topics) topic.add(new Option((module.value ? '' : modules[p.module] + ' · ')
      + parseInt(p.num,10) + '. ' + p.name,k));
    if (topics.has(unit)) topic.value = unit;
  }
  function sync(fn) {
    window.addEventListener('pageshow', e => { if (e.persisted) fn(); });
    window.addEventListener('storage', fn);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
  }
  const button = (text, i) => '<button class="study-option" type="button" data-choice="' + i
    + '"><span>' + 'АБВГД'[i] + '</span>' + esc(text) + '</button>';
  function focus(el) {
    el.focus({preventScroll:true});
    const rect = el.getBoundingClientRect();
    if (rect.top < 70 || rect.top > innerHeight * .55) el.scrollIntoView({block:'start'});
  }
  window.A101.study = { $, esc, read, save, ids, count, duration, label, subjects, sync, button, focus };
})();
