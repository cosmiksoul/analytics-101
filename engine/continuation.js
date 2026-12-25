/* Один порядок чтения для главной, кабинета и маршрутов. */
(() => {
  'use strict';
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  const course = window.A101;
  course.showPrevious = ({previous, back}, visible = true) => {
    const link = document.getElementById('previousLesson');
    link.hidden = !back || !visible;
    if (link.hidden) return;
    link.href = back;
    const mod = previous.id.split('-')[0].toUpperCase();
    link.textContent = 'Вернуться к ' + mod + ' ' + previous.num;
    link.title = previous.title;
  };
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
    const selected = read('a101-path', oldKey);
    const viewed = requested ?? selected;
    const key = validPath(viewed) ? viewed : '';
    const path = paths[key], parts = path ? stages(key) : [];
    const from = read('a101-path-starts', {})[key];
    const start = Number.isInteger(from) && from > 0 && from < parts.length ? from : 0;
    const active = path ? parts.slice(start).flat().map(id => lessons[id])
      : all.filter(p => !course.route?.core || !p.optional);
    const members = new Set(active.map(p => p.id));
    const sectionOK = (p, s) => typeof s === 'string' && (Array.isArray(p.sections)
      ? p.sections.includes(s) : Object.hasOwn(p.sections, s));
    const inPath = p => path && members.has(p.id);
    const href = (p, section, route = inPath(p) ? key : '') =>
      p.file + '.html' + (route ? '?path=' + route : '') + (sectionOK(p, section) ? '#' + section : '');
    const left = active.filter(p => !done.has(p.id));
    // Чтение вне маршрута меняет последнюю страницу, но не место в его программе.
    // В старой копии или после синхронизации место может быть только в last.
    const saved = path && read('a101-path-positions', {})[key];
    const useSaved = oldKey !== key && members.has(saved?.id);
    const cursor = useSaved ? lessons[saved.id] : previous;
    const anchor = useSaved ? saved.section : last.section;
    const index = active.indexOf(cursor);
    const continuing = index >= 0 && !done.has(cursor.id);
    // Если начали с середины, сначала идём вперёд. К пропускам возвращаемся в конце.
    const next = continuing ? cursor : active.slice(index + 1).find(p => !done.has(p.id)) || left[0];
    const section = continuing && sectionOK(cursor, anchor) ? anchor : '';
    const url = next ? href(next, section) : 'practice.html' + (key ? '?path=' + key : '');
    const back = previous && (!continuing || previous !== next)
      ? href(previous, last.section, !useSaved && inPath(previous) ? key : oldKey) : '';
    function practiceHref(p) {
      const at = p === next && section ? '&at=' + p.id + '.' + section : '';
      return 'practice.html' + (inPath(p) ? '?path=' + key + at : '') + '#' + p.id;
    }
    return {last, previous, key, path, selected, start, active, left, href, practiceHref, next, continuing, section, url, back};
  };
})();
