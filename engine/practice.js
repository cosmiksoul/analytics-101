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
  const rows = Object.entries(tasks).map(([id,t]) =>
    ({p:lessons[id], t, level:Math.min(t.level,3), minutes:t.level*15}));
  let search;
  function find(query) {
    if (!search) {
      const {terms, labels, cases, labs} = window.A101.search;
      const records = rows.map(row => {
        const {p,t} = row;
        const text = document.createElement('div');
        text.innerHTML = t.body;
        text.querySelectorAll('details').forEach(node => node.remove());
        return {...row, mod:p.module, chapter:p.name, label:labels[p.module] + ' ' + window.A101.modules[p.module],
          terms:terms[p.id] || [], task:[t.action,t.result,text.textContent].join(' '), files:[...t.files,...t.tools].join(' ')};
      });
      search = window.A101.searchIndex(records, cases, labs);
    }
    const {hits, correction} = search(query);
    return {ranked:hits.filter(h => h.row).map(h => h.step ? {...h.row, step:h.step} : h.row),
      cases:hits.filter(h => h.item).map(h => h.item), trainers:hits.filter(h => h.trainer), correction};
  }
  const available = rows.map(r => r.p);
  const target = () => location.hash.slice(1);
  let saved = ids(storage), limit = size;
  const entry = new URLSearchParams(location.search);
  const key = entry.get('path'), at = entry.get('at') || '';
  // Без явного path каталог остаётся самостоятельным, даже если на главной выбран маршрут.
  const lessonLink = () => window.A101.continuation(lessons, new Set(), key || '').href;
  let href = lessonLink();
  function prepare(p,t) {
    const tools = t.browser ? 'Без установки · архив по желанию'
      : 'В архиве · ' + t.tools.join(' · ') + (t.requirements ? ' · Для запуска кода нужны библиотеки' : '');
    const install = t.requirements ? '<p class="task-setup">Время на установку в оценку не входит. '
      + 'Перед запуском кода откройте терминал в распакованной папке и выполните '
      + '<code>python -m pip install -r requirements.txt</code></p>' : '';
    const anchor = p.module === 'team' ? '#team-practice' : '#practice-lab';
    const open = t.browser ? '<a href="' + esc(href(p)) + anchor + '" target="_blank" rel="noopener" '
      + 'class="btn accent" data-browser>Решить в браузере ↗</a>' : '';
    const files = t.downloads.map(([name,path],i) =>
      '<a download href="' + esc(path) + '" class="btn ' + (i || open ? 'ghost' : 'accent') + '">'
      + esc(name) + '</a>').join('');
    return '<div class="task-start"><h4>С чего начать</h4><p class="task-files">' + esc(tools)
      + '</p>' + install + '<p>' + esc(t.start) + '</p><div class="study-actions">' + open + files + '</div></div>';
  }
  function task({p,t,minutes,level,step}) {
    const section = at.startsWith(p.id + '.') ? at.slice(p.id.length + 1) : '';
    const url = section === 'lesson-end' ? href(p) + '#lesson-end' : href(p, section);
    const done = saved.has(p.id);
    return '<details class="task' + (done ? ' done' : '') + '" data-task="' + p.id + '"><summary>'
      + CourseUI.volume(p.module) + '<span class="task-info"><small>' + (done ? '✓ Выполнено · ' : '') + esc(label(p)) + '</small>'
      + '<b>' + esc(t.action) + '</b><small>' + esc(p.title) + '</small>'
      + '<span class="task-result">' + esc(t.result) + '</span>'
      + (step ? '<small>В кейсе · ' + esc(step) + '</small>' : '')
      + '</span><span class="difficulty">' + levelNames[level]
      + '</span><span class="task-meta">' + (minutes === 60 ? 'от часа' : '≈ ' + minutes + ' мин')
      + '</span>' + CourseUI.icon('down') + '</summary>'
      + '<div class="task-content">' + prepare(p,t)
      + '<h4>Задание</h4>' + t.body
      + '<div class="task-check"><h4>Как проверить</h4><p>' + esc(t.check) + '</p>'
      + (t.solution ? '<details class="solution"><summary>Сверить результат</summary>' + t.solution + '</details>' : '')
      + '</div>'
      + '<div class="task-bottom"><label><input type="checkbox" data-practice="' + p.id + '"'
      + (done ? ' checked' : '') + '>Я проверил решение</label>'
      + '<a href="' + url + '">Перейти к уроку</a></div></div></details>';
  }
  function render() {
    const query = controls.q.value.trim();
    const {module,topic,level,time,tool,status} = controls;
    const filtered = [module,topic,level,time,tool,status].some(c => c.value);
    const {ranked, cases, trainers, correction} = query ? find(query) : {ranked:rows, cases:[], trainers:[]};
    const relevant = p => p && (!module.value || p.module === module.value)
      && (!topic.value || p.topic === topic.value);
    const selected = ranked.filter(r => relevant(r.p)
      && (!level.value || r.level === Number(level.value))
      && (!time.value || (time.value === '60' ? r.minutes >= 60 : r.minutes <= Number(time.value)))
      && (!tool.value || r.t.tools.includes(tool.value)));
    const matches = selected.filter(r => !status.value || saved.has(r.p.id) === (status.value === 'done'));
    const n = selected.filter(r => saved.has(r.p.id)).length;
    const tally = status.value === 'new' ? 'Осталось ' + matches.length + ' из ' + selected.length
      : status.value === 'done' ? 'Выполнено ' + n + ' из ' + selected.length
      : count(selected.length,['задание','задания','заданий']) + ' · Выполнено ' + n;
    $('taskChips').innerHTML = Object.entries(controls).filter(([k,c]) => k !== 'q' && c.value)
      .map(([k,c]) => {
        const name = esc(c.selectedOptions[0].textContent);
        return '<button type="button" data-filter="' + k + '" aria-label="Снять фильтр «' + name + '»">'
          + name + ' <span aria-hidden="true">×</span></button>';
      }).join('');
    $('resetTasks').hidden = !query && !filtered;
    $('resetTasks').textContent = !query ? 'Сбросить фильтры' : filtered ? 'Сбросить всё' : 'Очистить поиск';
    const index = matches.findIndex(r => r.p.id === target());
    if (index >= limit) limit = Math.ceil((index+1)/size)*size;
    const open = new Set([...document.querySelectorAll('.task[open]')].map(e => e.dataset.task));
    const relatedCases = cases.filter(c => c.steps.some(([id]) => relevant(lessons[id])))
      .map(c => '<a class="task-case" href="cases.html?case=' + esc(c.key) + '">' + esc(c.title) + ' · четыре вопроса</a>');
    const relatedLabs = trainers.filter(({trainer,lab}) => trainer.lesson ? relevant(lessons[trainer.lesson])
      : lab.tasks.some(t => relevant(lessons[t.lesson])))
      .map(({trainer,lab}) => '<a class="task-case" href="' + esc(trainer.href) + '">'
        + esc(trainer === lab ? trainer.title : lab.title + ' · ' + trainer.title) + '</a>');
    const group = (title, links) => links.length ? '<h3>' + title + '</h3>' + links.join('') : '';
    const books = cases.filter(c => window.A101.books[c.key] && c.steps.some(([id]) => relevant(lessons[id])))
      .map(c => '<a class="task-case" href="#book-' + esc(c.key) + '">' + esc(c.title) + ' · свой вывод и разбор</a>');
    const related = group('Тренажёры', relatedLabs) + group('Кейсы', relatedCases) + group('Исследования в Warpbook', books);
    $('taskCount').textContent = [selected.length || !related ? tally : '',
      relatedLabs.length && 'Тренажёры — ' + relatedLabs.length,
      relatedCases.length && 'Кейсы — ' + relatedCases.length,
      books.length && 'Исследования — ' + books.length,
      correction && (selected.length || related) && 'По запросу «' + correction + '»'].filter(Boolean).join(' · ');
    const empty = selected.length && status.value
      ? (status.value === 'new' ? 'Все задания в этой выборке выполнены.' : 'В этой выборке ещё нет выполненных заданий.')
        + ' <button type="button" class="study-link" id="dropStatus">Показать все статусы</button>'
      : filtered && ranked.length
      ? 'Нет заданий с такими фильтрами. <button type="button" class="study-link" id="dropTaskFilters">Снять фильтры</button>'
      : 'Задание не найдено. Попробуйте номер урока, например «ML 2.2», или название темы.';
    $('taskList').innerHTML = related + (matches.length
      ? (related ? '<h3>Задания к урокам</h3>' : '') + matches.slice(0,limit).map(task).join('')
      : related ? '' : '<p class="study-empty">' + empty + '</p>');
    for (const el of document.querySelectorAll('.task')) el.open = open.has(el.dataset.task) || el.dataset.task === target();
    $('moreTasks').hidden = limit >= matches.length;
  }
  function address(hash) {
    const url = new URL(location.href);
    url.hash = hash;
    const filters = new URLSearchParams();
    if (key && /^[a-z0-9-]{1,60}$/.test(key)) filters.set('path',key);
    for (const [k,c] of Object.entries(controls)) {
      if (c.value) {
        filters.set(k,c.value);
        url.searchParams.set(k,c.value);
      }
      else url.searchParams.delete(k);
    }
    try { sessionStorage.setItem('a101-practice-filters',filters.toString()); } catch { /* локальная копия */ }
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
    address(target());
    render();
    const ref = [...document.querySelectorAll('.task')].find(el => el.dataset.task === target());
    if (ref) ref.scrollIntoView();
  }
  function filter() {
    $('taskFeedback').replaceChildren();
    limit = size;
    subjects(controls.module,controls.topic,available);
    address('');
    render();
  }
  for (const c of Object.values(controls)) c.addEventListener(c === controls.q ? 'input' : 'change',filter);
  function reset(keepQuery) {
    for (const c of Object.values(controls)) if (c !== controls.q || !keepQuery) c.value = '';
    filter();
    controls.q.focus();
  }
  $('resetTasks').onclick = () => reset(false);
  $('taskChips').onclick = e => {
    const button = e.target.closest('button[data-filter]');
    if (!button) return;
    controls[button.dataset.filter].value = '';
    filter();
    ($('taskChips').querySelector('button') || $('toggleFilters')).focus();
  };
  $('taskList').addEventListener('click', e => {
    if (e.target.id === 'dropStatus') {
      controls.status.value = '';
      filter();
      $('taskList').querySelector('.task summary')?.focus();
      return;
    }
    if (e.target.id === 'dropTaskFilters') return reset(true);
    const d = e.target.closest('.task > summary')?.parentElement;
    if (d) address(d.open ? '' : d.dataset.task);
  });
  function mark(id, checked) {
    const next = ids(storage);
    if (checked) next.add(id); else next.delete(id);
    if (!save(storage,[...next])) return false;
    saved = next;
    if (controls.status.value) address('');
    render();
    return true;
  }
  $('taskList').onchange = e => {
    const id = e.target.dataset.practice;
    if (!id) return;
    const checked = e.target.checked;
    const index = [...document.querySelectorAll('.task')].findIndex(d => d.dataset.task === id);
    if (!mark(id,checked)) { e.target.checked = !checked; return; }
    const feedback = $('taskFeedback');
    const title = '«' + lessons[id].title + '»';
    feedback.textContent = checked ? title + ' выполнено.' : 'Снята отметка о выполнении задания ' + title + '.';
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'study-link';
    undo.textContent = 'Отменить';
    feedback.append(undo);
    undo.onclick = () => {
      if (!mark(id,!checked)) return;
      feedback.textContent = 'Изменение отменено.';
      const input = $('taskList').querySelector('[data-practice="' + id + '"]');
      if (input) input.closest('details').open = true;
      (input || $('toggleFilters')).focus();
    };
    const input = $('taskList').querySelector('[data-practice="' + id + '"]');
    const summaries = document.querySelectorAll('.task summary');
    const next = input || summaries[index] || summaries[index-1] || undo;
    next.focus();
    if (next !== undo && next.getBoundingClientRect().top < feedback.getBoundingClientRect().bottom) {
      next.scrollIntoView({block:'center',behavior:'instant'});
    }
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
  if (innerWidth < 620 || innerHeight <= 800 || Object.values(controls).some(c => c.value)) collapse(true);
  window.addEventListener('hashchange', init);
  sync(() => { saved = ids(storage); href = lessonLink(); render(); });
})();
