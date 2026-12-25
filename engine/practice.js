(() => {
  'use strict';
  const { study, lessons, tasks } = window.A101;
  const { $, esc, ids, save, subjects, count, label, sync } = study;
  const storage = 'a101-practice';
  const controls = { q:$('taskQuery'), module:$('taskModule'), topic:$('taskTopic'), level:$('taskLevel'),
    time:$('taskTime'), tool:$('taskTool'), status:$('taskStatus') };
  const features = [...new Set(Object.values(tasks).flatMap(t => t.tools))].sort();
  for (const f of features) controls.tool.add(new Option(f,f));
  const size = 20;
  const levelNames = ['', 'Базовая', 'Средняя', 'Продвинутая'];
  const norm = s => s.toLowerCase().replace(/ё/g,'е').replace(/[\s‑–—-]+/g,' ').trim();
  const rows = Object.entries(tasks).map(([id,t]) => {
    const p = lessons[id];
    const text = document.createElement('div');
    text.innerHTML = t.body;
    return {p,t, level:Math.min(t.level,3), minutes:t.level*15,
      terms:norm([label(p), p.module, p.title, p.name, t.files.join(' '), t.tools.join(' '), text.textContent].join(' '))};
  });
  const available = rows.map(r => r.p);
  const target = () => location.hash.slice(1);
  let saved = ids(storage), limit = size;
  const entry = new URLSearchParams(location.search);
  const key = entry.get('path'), at = entry.get('at') || '';
  // Без явного path каталог остаётся самостоятельным, даже если на главной выбран маршрут.
  const lessonLink = () => window.A101.continuation(lessons, new Set(), key || '').href;
  let href = lessonLink();
  function task({p,t,minutes,level}) {
    const section = at.startsWith(p.id + '.') ? at.slice(p.id.length + 1) : '';
    const url = href(p, section);
    const done = saved.has(p.id);
    return '<details class="task' + (done ? ' done' : '') + '" data-task="' + p.id + '"><summary>'
      + CourseUI.volume(p.module) + '<span class="task-info"><small>' + (done ? '✓ Выполнено · ' : '') + esc(label(p)) + '</small>'
      + '<b>' + esc(p.title) + '</b></span><span class="difficulty">' + levelNames[level]
      + '</span><span class="task-meta">' + (minutes === 60 ? 'от часа' : '≈ ' + minutes + ' мин')
      + '</span>' + CourseUI.icon('down') + '</summary>'
      + '<div class="task-content"><p class="task-files">' + esc(t.tools.join(' · ')) + '</p>' + t.body + '<div class="study-actions">'
      + t.downloads.map(([name,path],i) => '<a download href="' + esc(path) + '" class="btn '
        + (i ? 'ghost' : 'accent') + '">' + esc(name) + '</a>').join('') + '</div>'
      + '<div class="task-bottom"><label><input type="checkbox" data-practice="' + p.id + '"'
      + (done ? ' checked' : '') + '>Выполнено</label>'
      + '<a href="' + url + '">Перейти к уроку</a></div></div></details>';
  }
  function render() {
    const words = norm(controls.q.value).split(' ');
    const {module,topic,level,time,tool,status} = controls;
    const matches = rows.filter(r => (!module.value || r.p.module === module.value)
      && (!topic.value || r.p.topic === topic.value)
      && (!level.value || r.level === Number(level.value))
      && (!time.value || (time.value === '60' ? r.minutes >= 60 : r.minutes <= Number(time.value)))
      && (!tool.value || r.t.tools.includes(tool.value))
      && (!status.value || saved.has(r.p.id) === (status.value === 'done'))
      && words.every(w => r.terms.includes(w)));
    const n = matches.filter(r => saved.has(r.p.id)).length;
    $('taskCount').textContent = count(matches.length,['задание','задания','заданий']) + ' · Выполнено ' + n;
    $('resetTasks').hidden = !Object.values(controls).some(c => c.value);
    const index = matches.findIndex(r => r.p.id === target());
    if (index >= limit) limit = Math.ceil((index+1)/size)*size;
    const open = new Set([...document.querySelectorAll('.task[open]')].map(e => e.dataset.task));
    $('taskList').innerHTML = matches.length ? matches.slice(0,limit).map(task).join('')
      : '<p class="study-empty">Заданий с такими условиями нет. Попробуйте убрать один из фильтров.</p>';
    for (const el of document.querySelectorAll('.task')) el.open = open.has(el.dataset.task) || el.dataset.task === target();
    $('moreTasks').hidden = limit >= matches.length;
  }
  function address(hash) {
    const url = new URL(location.href);
    url.hash = hash;
    for (const [k,c] of Object.entries(controls)) {
      if (c.value) url.searchParams.set(k,c.value);
      else url.searchParams.delete(k);
    }
    try { history.replaceState(null,'',url.href); } catch { /* локальная копия */ }
  }
  function init() {
    const params = new URLSearchParams(location.search);
    subjects(controls.module,controls.topic,available);
    for (const [k,c] of Object.entries(controls)) {
      const value = params.get(k) || '';
      if (!c.options || [...c.options].some(o => o.value === value)) c.value = value;
    }
    subjects(controls.module,controls.topic,available);
    render();
    const ref = [...document.querySelectorAll('.task')].find(el => el.dataset.task === target());
    if (ref) ref.scrollIntoView();
  }
  function filter() {
    limit = size;
    subjects(controls.module,controls.topic,available);
    address('');
    render();
  }
  for (const c of Object.values(controls)) c.addEventListener(c === controls.q ? 'input' : 'change',filter);
  $('resetTasks').onclick = () => {
    Object.values(controls).forEach(c => { c.value = ''; });
    filter();
    controls.q.focus();
  };
  $('taskList').addEventListener('click', e => {
    const d = e.target.closest('.task > summary')?.parentElement;
    if (d) address(d.open ? '' : d.dataset.task);
  });
  $('taskList').onchange = e => {
    const id = e.target.dataset.practice;
    if (!id) return;
    const next = ids(storage);
    if (e.target.checked) next.add(id); else next.delete(id);
    if (!save(storage,[...next])) { e.target.checked = !e.target.checked; return; }
    saved = next;
    if (controls.status.value) address('');
    render();
    $('taskList').querySelector('[data-practice="' + id + '"]')?.focus({preventScroll:true});
  };
  $('moreTasks').onclick = () => {
    const at = limit;
    limit += size;
    render();
    document.querySelectorAll('.task summary')[at]?.focus();
  };
  const collapse = hidden => {
    $('practiceFilters').hidden = hidden;
    $('toggleFilters').setAttribute('aria-expanded',String(!hidden));
  };
  $('toggleFilters').onclick = () => collapse(!$('practiceFilters').hidden);
  init();
  if (innerWidth < 620 && !Object.values(controls).some(c => c.value)) collapse(true);
  window.addEventListener('hashchange', init);
  sync(() => { saved = ids(storage); href = lessonLink(); render(); });
})();
