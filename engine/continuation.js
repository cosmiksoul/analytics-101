/* Один порядок чтения для главной, кабинета и маршрутов. */
(() => {
  'use strict';
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  const course = window.A101;
  course.continuation = (lessons, done, requested) => {
    const paths = course.paths || course.routes;
    const all = Object.values(lessons);
    const last = read('a101-last', {});
    const previous = all.find(p => p.id === last.id) || all.find(p => p.file === last.file);
    const validPath = k => typeof k === 'string' && Object.hasOwn(paths, k);
    const stages = k => paths[k].stages.map(s => s.ids || s);
    const oldKey = previous && validPath(last.path) && stages(last.path).some(ids => ids.includes(previous.id))
      ? last.path : '';
    // На странице маршрутов возможен просмотр другой программы без смены сохранённой цели.
    const selected = requested ?? read('a101-path', oldKey);
    const key = validPath(selected) ? selected : '';
    const path = paths[key], parts = path ? stages(key) : [];
    const from = read('a101-path-starts', {})[key];
    const start = Number.isInteger(from) && from > 0 && from < parts.length ? from : 0;
    const active = path ? parts.slice(start).flat().map(id => lessons[id])
      : all.filter(p => !course.route?.core || !p.optional);
    const members = new Set(active.map(p => p.id));
    const sectionOK = (p, s) => typeof s === 'string' && (Array.isArray(p.sections)
      ? p.sections.includes(s) : Object.hasOwn(p.sections, s));
    const href = (p, section, route = path && members.has(p.id) ? key : '') =>
      p.file + '.html' + (route ? '?path=' + route : '') + (sectionOK(p, section) ? '#' + section : '');
    const left = active.filter(p => !done.has(p.id));
    const index = active.indexOf(previous);
    const continuing = index >= 0 && !done.has(previous.id);
    // Если начали с середины, сначала идём вперёд. К пропускам возвращаемся в конце.
    const next = continuing ? previous : active.slice(index + 1).find(p => !done.has(p.id)) || left[0];
    const section = continuing && sectionOK(previous, last.section) ? last.section : '';
    const url = next ? href(next, section) : 'practice.html' + (key ? '?path=' + key : '');
    const back = previous && !continuing ? href(previous, last.section,
      path && members.has(previous.id) ? key : oldKey) : '';
    return {last, previous, key, path, start, active, left, href, next, continuing, section, url, back};
  };
})();
