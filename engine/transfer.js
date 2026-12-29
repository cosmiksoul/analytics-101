/* Перенос прогресса. В файл попадают только данные курса, без настроек и содержимого уроков. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dialog = $('progress'), input = $('importProgress'), preview = $('importPreview');
  const { storageKey, catalog, labs: labCatalog } = window.A101;
  const ids = Object.keys(catalog);
  const pages = new Map([...document.querySelectorAll('[data-lesson]')].map(a => {
    const id = a.dataset.lesson;
    return [id, {
      id, file: a.getAttribute('href').split(/[?#]/)[0].replace(/\.html$/, ''),
      title: a.querySelector('.lesson-name').firstChild.textContent,
      num: a.querySelector('.lesson-num').textContent,
    }];
  }));
  const format = 'analytics-101', version = 1;
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  const validAnswer = (id, q, i) => Object.hasOwn(catalog[id].choices, q)
    && Number.isInteger(i) && i >= 0 && i < catalog[id].choices[q];
  const validSection = ({ id, section }) => typeof section === 'string'
    && Object.hasOwn(catalog[id].sections, section);
  const validList = x => Array.isArray(x) && x.every(id => pages.has(id));
  const sqlKey = id => 'a101-sql-ok-' + id;
  const ltvKey = id => 'a101-ltv-ok-' + id;
  const caseKey = id => 'a101-case-' + id;
  const investigationKey = id => 'a101-wb-done-' + id;
  const validSteps = (id, n) => Object.hasOwn(labCatalog.cases, id)
    && Number.isInteger(n) && n >= 0 && n <= labCatalog.cases[id];
  function validLabs(data) {
    if (data === undefined) return true;
    return record(data) && Array.isArray(data.sql) && data.sql.every(id => labCatalog.sql.includes(id))
      && (data.ltv === undefined || (Array.isArray(data.ltv) && data.ltv.every(id => labCatalog.ltv.includes(id))))
      && (data.investigations === undefined || (Array.isArray(data.investigations)
        && data.investigations.every(id => labCatalog.investigations.includes(id))))
      && record(data.cases) && Object.entries(data.cases).every(([id, n]) => validSteps(id, n));
  }
  const stages = window.A101.studyStages;
  const isPath = id => typeof id === 'string' && Object.hasOwn(stages,id);
  const validPosition = ([key,p]) => isPath(key) && record(p) && pages.has(p.id)
    && window.A101.paths[key].stages.some(ids => ids.includes(p.id))
    && (p.section === undefined || validSection(p));
  const positions = rows => Object.fromEntries(Object.entries(rows || {}).filter(validPosition)
    .map(([key,{id,section}]) => [key,{id,section}]));
  function validStudy(data) {
    if (data === undefined) return true; // файл, скачанный до появления учебных разделов
    return record(data) && validList(data.practice) && record(data.repeats) && record(data.starts)
      && (data.path === '' || isPath(data.path))
      && (data.positions === undefined || record(data.positions) && Object.entries(data.positions).every(validPosition))
      && Object.entries(data.starts).every(([k,i]) => isPath(k) && Number.isInteger(i) && i >= 0 && i < stages[k])
      && Object.entries(data.repeats).every(([key,v]) => {
        const [id,q] = key.split(':');
        return key === id + ':' + q && pages.has(id) && Object.hasOwn(catalog[id].choices,q)
          && record(v) && Number.isInteger(v.step) && v.step >= 0 && v.step <= 5
          && Number.isInteger(v.due) && v.due > 0 && v.due < 100000;
      });
  }
  function valid(data) {
    if (!record(data) || !validStudy(data.study) || !validLabs(data.labs) || data.format !== format || data.version !== version
      || !validList(data.completed) || !validList(data.bookmarks) || !record(data.answers)) return false;
    if (data.last !== null && (!record(data.last) || !pages.has(data.last.id)
      || (data.last.path !== undefined && !isPath(data.last.path))
      || (data.last.section !== undefined && !validSection(data.last)))) return false;
    return Object.entries(data.answers).every(([id, answers]) => pages.has(id) && record(answers)
      && Object.entries(answers).every(([q, i]) => validAnswer(id, q, i)));
  }
  const get = (key, fallback) => JSON.parse(localStorage.getItem(key) ?? JSON.stringify(fallback));
  function snapshot() {
    const completed = get(storageKey, []), bookmarks = get('a101-marks', []);
    const answers = {};
    for (const id of ids) {
      const row = get(id + '-answers', {});
      if (!record(row)) throw new Error('answers');
      const pairs = Object.entries(row).filter(([q, i]) => validAnswer(id, q, i));
      if (pairs.length) answers[id] = Object.fromEntries(pairs);
    }
    const saved = get('a101-last', null);
    let last = null;
    if (saved && pages.has(saved.id)) {
      last = { id: saved.id };
      if (isPath(saved.path)) last.path = saved.path;
      if (validSection(saved)) last.section = saved.section;
    }
    const known = list => [...new Set(list.filter(id => pages.has(id)))];
    const study = { practice:known(get('a101-practice', [])), repeats:get('a101-repeats', {}),
      starts:get('a101-path-starts', {}), path:get('a101-path', ''),
      positions:positions(get('a101-path-positions', {})) };
    const labs = { sql: labCatalog.sql.filter(id => localStorage.getItem(sqlKey(id)) === '1'), cases: {} };
    const solved = labCatalog.ltv.filter(id => localStorage.getItem(ltvKey(id)) === '1');
    if (solved.length) labs.ltv = solved;
    // Отчёты и история запросов остаются в Warpbook. Переносим только явные отметки.
    const done = labCatalog.investigations.filter(id => localStorage.getItem(investigationKey(id)) === '1');
    if (done.length) labs.investigations = done;
    for (const id of Object.keys(labCatalog.cases)) {
      const n = Number(localStorage.getItem(caseKey(id)));
      if (n > 0 && validSteps(id, n)) labs.cases[id] = n;
    }
    return { format, version, completed: known(completed), bookmarks: known(bookmarks), answers, last, study, labs };
  }
  function additions(local, incoming) {
    const extra = (list, saved) => [...new Set(list)].filter(id => !saved.includes(id));
    const completed = extra(incoming.completed, local.completed);
    const bookmarks = extra(incoming.bookmarks, local.bookmarks);
    const answers = {};
    let conflicts = 0;
    for (const [id, row] of Object.entries(incoming.answers)) {
      for (const [q, value] of Object.entries(row)) {
        const previous = local.answers[id]?.[q];
        if (previous === undefined) (answers[id] ??= {})[q] = value;
        else if (previous !== value) conflicts++;
      }
    }
    const study = {practice:[], repeats:{}, starts:{}, positions:{}, path:''};
    if (incoming.study) {
      study.practice = extra(incoming.study.practice, local.study.practice);
      if (!local.study.path) study.path = incoming.study.path;
      for (const [k,i] of Object.entries(incoming.study.starts)) {
        if (!Object.hasOwn(local.study.starts,k)) study.starts[k] = i;
      }
      for (const [k,v] of Object.entries(positions(incoming.study.positions))) {
        if (!Object.hasOwn(local.study.positions,k)) study.positions[k] = v;
      }
      for (const [k,v] of Object.entries(incoming.study.repeats)) {
        const [id,q] = k.split(':');
        const original = incoming.answers[id]?.[q];
        if (original !== undefined && (local.answers[id]?.[q] ?? original) === original && !Object.hasOwn(local.study.repeats,k)) {
          study.repeats[k] = {step:v.step, due:v.due};
        }
      }
    }
    const labs = { sql: extra(incoming.labs?.sql ?? [], local.labs.sql), cases: {} };
    labs.ltv = extra(incoming.labs?.ltv ?? [], local.labs.ltv ?? []);
    labs.investigations = extra(incoming.labs?.investigations ?? [], local.labs.investigations ?? []);
    for (const [id, n] of Object.entries(incoming.labs?.cases ?? {})) {
      if (n > (local.labs.cases[id] ?? 0)) labs.cases[id] = n;
    }
    return { completed, bookmarks, answers, conflicts, study, labs };
  }
  function labStats({sql, ltv = [], cases, investigations = []}, previous = {}) {
    // В предпросмотре считаем только новые шаги. В файл пишем полный результат.
    const steps = Object.entries(cases).reduce((sum, [id, n]) => sum + n - (previous[id] ?? 0), 0);
    return (sql.length ? ' · Задач SQL — ' + sql.length : '')
      + (ltv.length ? ' · Задач LTV — ' + ltv.length : '')
      + (steps ? ' · Шагов в кейсах — ' + steps : '')
      + (investigations.length ? ' · Исследований — ' + investigations.length : '');
  }
  const count = data => Object.values(data.answers).reduce((n, row) => n + Object.keys(row).length, 0);
  const stats = (data, local) => 'Уроков\u00a0—\u00a0' + data.completed.length + ' · Закладок\u00a0—\u00a0'
    + data.bookmarks.length + ' · Ответов\u00a0—\u00a0' + count(data)
    + labStats(data.labs, local?.labs.cases)
    + (data.study.practice.length ? ' · Заданий — ' + data.study.practice.length : '')
    + (Object.keys(data.study.repeats).length ? ' · Повторений — ' + Object.keys(data.study.repeats).length : '')
    + (data.study.path || Object.keys(data.study.starts).length ? ' · Выбор маршрута' : '')
    + (Object.keys(data.study.positions).length ? ' · Места чтения в маршрутах — ' + Object.keys(data.study.positions).length : '');
  const message = (text, error = false) => {
    $('importMessage').textContent = text;
    $('importMessage').classList.toggle('error', error);
  };
  const readError = () => message('Не удалось прочитать прогресс. Проверьте доступ к хранилищу браузера.', true);
  let incoming;
  function reset() {
    incoming = null;
    preview.hidden = true;
    input.value = '';
    message('');
  }
  function showStats() {
    $('localStats').textContent = '';
    $('downloadProgress').disabled = $('chooseProgress').disabled = true;
    try {
      $('localStats').textContent = stats(snapshot());
      $('downloadProgress').disabled = $('chooseProgress').disabled = false;
    } catch (e) { readError(); }
  }
  function open() {
    if (dialog.open) return;
    reset();
    showStats();
    dialog.showModal();
  }
  document.querySelector('[data-transfer]').addEventListener('click', open);
  $('closeProgress').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (dialog.open) return; // Уже открыт повторно по ссылке.
    reset();
    if (location.hash === '#progress') {
      try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) { /* локальная копия */ }
    }
  });
  const fromLink = () => { if (location.hash === '#progress') open(); };
  window.addEventListener('hashchange', fromLink);
  fromLink();

  const backup = () => {
    const data = window.A101.personalTransfer.backup(snapshot());
    // Произвольные поля из хранилища не входят в копию, даже у известных записей.
    data.personal.notes = data.personal.notes.map(({key,id,section,at,text,quote}) => ({key,id,section,at,text,quote}));
    data.personal.recent = data.personal.recent.map(({id,at}) => ({id,at}));
    return data;
  };
  const compatible = data => valid(data) && window.A101.personalTransfer.valid(data.personal);
  $('downloadProgress').addEventListener('click', () => {
    try {
      const blob = new Blob([JSON.stringify(backup())], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'analytics-101-' + new Date().toISOString().slice(0, 10) + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch (e) { readError(); }
  });
  $('chooseProgress').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    incoming = null;
    preview.hidden = true;
    message('');
    const file = input.files[0];
    if (!file) return;
    let data;
    try {
      if (file.size > 16 * 1024 * 1024) throw new Error('size');
      data = JSON.parse(await file.text());
      if (!compatible(data)) throw new Error('format');
    } catch (e) {
      if (input.files[0] === file) {
        reset();
        message('Файл не подходит. Выберите JSON, скачанный через «Прогресс» этого курса.', true);
      }
      return;
    }
    if (input.files[0] !== file) return;
    showPreview(data);
  });
  function showPreview(data) {
    let local;
    try { local = snapshot(); } catch (e) { readError(); return; }
    const delta = additions(local, data);
    $('importStats').textContent = stats(delta, local) + (delta.conflicts
      ? '. Расхождений в ответах — ' + delta.conflicts + '. Сохраним ваши ответы.' : '');
    const last = data.last;
    $('lastOption').hidden = !last;
    $('takeLast').checked = !!last && !local.last;
    if (last) {
      const page = pages.get(last.id);
      $('lastOption').querySelector('span').textContent = 'Продолжить с урока ' + page.num + ' «' + page.title + '»'
        + (last.section ? ', раздел «' + catalog[last.id].sections[last.section] + '»' : '');
    }
    try { $('personalStats').textContent = window.A101.personalTransfer.changes(data.personal); }
    catch (e) { readError(); return; }
    incoming = data;
    preview.hidden = false;
    $('mergeProgress').scrollIntoView({ block: 'nearest' });
  }
  // Для разового переноса используем тот же формат, проверку и явное объединение.
  window.A101.progressTransfer = { open, reset, backup, compatible, stats, showPreview };
  $('cancelImport').addEventListener('click', () => { reset(); $('chooseProgress').focus(); });
  $('mergeProgress').addEventListener('click', () => {
    if (!incoming) return;
    // Повторно читаем данные, если во время предпросмотра ученик работал в соседней вкладке.
    const before = new Map();
    function write(key, value) {
      const old = localStorage.getItem(key);
      localStorage.setItem(key, JSON.stringify(value));
      before.set(key, old);
    }
    try {
      const local = snapshot(), delta = additions(local, incoming);
      for (const id of delta.labs.ltv) write(ltvKey(id), 1);
      for (const id of delta.labs.sql) write(sqlKey(id), 1);
      for (const id of delta.labs.investigations) write(investigationKey(id), 1);
      for (const [id, n] of Object.entries(delta.labs.cases)) write(caseKey(id), n);
      if (delta.completed.length) write(storageKey, [...get(storageKey, []), ...delta.completed]);
      if (delta.bookmarks.length) write('a101-marks', [...get('a101-marks', []), ...delta.bookmarks]);
      for (const [id, row] of Object.entries(delta.answers)) {
        const key = id + '-answers';
        write(key, { ...get(key, {}), ...row });
      }
      const {practice, repeats, starts, path} = delta.study;
      if (practice.length) write('a101-practice', [...get('a101-practice', []), ...practice]);
      if (Object.keys(repeats).length) write('a101-repeats', {...get('a101-repeats', {}), ...repeats});
      if (Object.keys(starts).length) write('a101-path-starts', {...get('a101-path-starts', {}), ...starts});
      if (path) write('a101-path', path);
      if (Object.keys(delta.study.positions).length) {
        write('a101-path-positions', {...local.study.positions, ...delta.study.positions});
      }
      if (incoming.last && $('takeLast').checked) {
        const {id, section, path} = incoming.last;
        write('a101-last', { ...pages.get(id), section, path });
      }
      window.A101.personalTransfer.changes(incoming.personal, write);
      reset();
      window.dispatchEvent(new Event('a101-progress-change'));
      showStats();
      message('Готово. Прогресс объединён.');
      $('closeProgress').focus();
    } catch (e) {
      try {
        for (const [k, old] of [...before].reverse()) {
          if (old === null) localStorage.removeItem(k);
          else localStorage.setItem(k, old);
        }
        message('Не удалось сохранить прогресс. Проверьте свободное место и доступ к хранилищу.', true);
      } catch (rollbackError) {
        message('Не удалось восстановить все данные. Проверьте прогресс после перезагрузки страницы.', true);
      }
    }
  });
})();
