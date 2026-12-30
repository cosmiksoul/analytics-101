/* Экспортирует только выбранные поля текущего кабинета. Хранилище и резервные копии не меняет. */
(() => {
  'use strict';
  const {lessons, modules, courseUrl, labs, journal, route, obsidianZip} = window.A101;
  const all = Object.values(lessons);
  const start = '00 Моё обучение', notesIndex = 'Мои заметки к урокам';
  const marksIndex = 'Мои закладки', progress = 'Мой прогресс';
  const $ = id => document.getElementById(id);
  const wiki = name => '[[' + name + ']]';
  const home = '[[' + start + '|Моё обучение]]';
  const link = p => wiki(p.vaultName);
  const dateTime = stamp => new Date(stamp).toLocaleString('ru-RU',{dateStyle:'long',timeStyle:'short'});
  const web = (url, label='На сайте ↗') => '[' + label + '](' + courseUrl + url + ')';
  const groups = items => Object.keys(modules).map(k => [modules[k],items.filter(p => p.mod===k)]).filter(([,ps]) => ps.length);

  // Цитаты и записи — обычный текст. Не превращаем их в разметку, встраивания или служебные поля.
  function literal(value, prefix='') {
    return value.split(/\r\n?|\n/).map(line => prefix + line
      .replace(/([\\\x60*_~\[\]<>|$#^])/g,'\\$1').replace(/%%/g,'\\%\\%')
      .replace(/^([-+=])/,'\\$1').replace(/^(\d+)([.)])/,'$1\\$2')).join('  \n');
  }

  function notebook(notes, put) {
    const byLesson = new Map();
    for (const note of notes) {
      if (!byLesson.has(note.id)) byLesson.set(note.id, []);
      byLesson.get(note.id).push(note);
    }
    const index = ['# ' + notesIndex, home];
    for (const [id, entries] of byLesson) {
      const p = lessons[id], name = 'Заметки · ' + p.vaultName;
      const page = ['# ' + name, wiki(notesIndex) + ' · ' + link(p)];
      index.push('- [[' + name + '|' + p.vaultName + ']] · ' + entries.length);
      for (const n of entries) {
        const section = Object.hasOwn(p.sections,n.section) ? n.section : '';
        const url = p.file + '.html' + (section ? '#' + section : '');
        page.push('## ' + (section ? p.sections[section] : p.title),
          dateTime(n.at) + ' · ' + web(url,section ? 'К разделу ↗' : 'К уроку ↗'));
        if (n.quote) page.push(literal(n.quote,'> '));
        page.push(literal(n.text));
      }
      put('Заметки/' + name, page);
    }
    put(notesIndex, index);
  }

  function overview(s) {
    const marked = all.filter(p => s.marks.has(p.id));
    const done = all.filter(p => s.done.has(p.id));
    const tasks = all.filter(p => s.practice.has(p.id));
    const studies = labs.investigations.filter(id => journal.read('a101-wb-done-'+id,0)===1);
    const started = !!(done.length || tasks.length || s.path || route.core || s.previous || s.total || studies.length
      || s.sql.length || s.ltv.length || s.cases.some(c => c.passed));
    return {marked,done,tasks,studies,started};
  }

  function progressPage(s, {done,tasks,studies}) {
    const page = ['# ' + progress, home];
    if (s.path || route.core) {
      page.push('## ' + (s.path?.title || 'Основной маршрут'),
        (s.start ? 'Начальный этап — ' + (s.start+1) + '. ' : '') +
        'Прочитано уроков — ' + (s.active.length-s.left.length) + ' из ' + s.active.length + '.');
    }
    if (s.next) {
      page.push('**Продолжить** · ' + link(s.next) + ' · ' + web(s.url, s.section ? s.next.sections[s.section] + ' ↗' : 'На сайте ↗'));
    } else page.push('Маршрут пройден. ' + web(s.url,'Перейти к практике ↗'));
    if (s.back) page.push('Последний открытый урок · ' + link(s.previous) + ' · ' + web(s.back));
    page.push('## Весь учебник', 'Прочитано уроков — ' + done.length + ' из ' + all.length + '. ' +
      'Выполнено заданий к урокам — ' + tasks.length + '.');
    if (s.total) page.push('Верно с первой попытки — ' + s.right + ' из ' + s.total + '. К повторению — ' + s.due + '.');
    const answers = new Map(s.answers.map(a => [a.p.id,a]));
    const table = ['| Модуль | Прочитано | Выполнено заданий |','| --- | ---: | ---: |'];
    const details = [];
    for (const [title,ps] of groups(all)) {
      const n = ps.filter(p => s.done.has(p.id)).length;
      table.push('| '+title+' | '+n+' из '+ps.length+' | '+ps.filter(p => s.practice.has(p.id)).length+' |');
      const list = [];
      for (const p of ps) {
        const status = [], a = answers.get(p.id);
        if (s.done.has(p.id)) status.push('прочитано');
        if (s.practice.has(p.id)) status.push('задание выполнено');
        if (a) status.push('самопроверка '+a.ok+' из '+a.n + (a.misses ? ', к повторению '+a.misses : ''));
        if (status.length) list.push('- '+link(p)+' — '+status.join(' · '));
      }
      if (list.length) details.push('### '+title,list.join('\n'));
    }
    page.push(table.join('\n'),...details);
    const practice = ['- SQL — '+s.sql.length+' из '+labs.sql.length,
      '- LTV — '+s.ltv.length+' из '+labs.ltv.length,
      '- Исследования — '+studies.length+' из '+labs.investigations.length,
      '- Кейсы — '+s.cases.filter(c => c.passed===c.steps).length+' из '+s.cases.length];
    for (const c of s.cases.filter(c => c.passed)) practice.push('  - '+c.title+' · шагов пройдено '+c.passed+' из '+c.steps);
    page.push('## Практика',practice.join('\n'), web('practice.html','Открыть практику ↗'));
    return page;
  }

  function build(s, stats, selected) {
    const files = new Map();
    const put = (name, blocks) => files.set('Из кабинета/' + name + '.md',blocks.join('\n\n')+'\n');
    const summary = ['# Моё обучение', 'Выгрузка из «Аналитики 101» · '+dateTime(Date.now())];
    if (selected.notes) {
      notebook(s.notes, put);
      summary.push(wiki(notesIndex)+' · '+s.notes.length);
    }
    if (selected.marks) {
      const page = ['# '+marksIndex,home];
      for (const [title,ps] of groups(stats.marked)) {
        page.push('## '+title,ps.map(p => '- '+link(p)+' · '+web(p.file+'.html')).join('\n'));
      }
      put(marksIndex,page);
      summary.push(wiki(marksIndex)+' · '+stats.marked.length);
    }
    if (selected.progress) {
      put(progress,progressPage(s,stats));
      summary.push(wiki(progress)+' · прочитано '+stats.done.length+' из '+all.length);
    }
    summary.push('---', wiki('00 Начать здесь')+' · '+web('personal.html#obsidian','Обновить выгрузку ↗'),
      'Ссылки на уроки работают внутри полного учебника. Сохраняйте свои записи в папке «Мои заметки». ' +
      'Перед обновлением перенесите старую папку «Из кабинета» за пределы хранилища. Сайт не получает правки из Obsidian.');
    put(start,summary);
    return files;
  }

  // Только публичный ZIP курса загружается с сайта. Папка «Из кабинета» собирается локально.
  async function textbook(signal) {
    const response = await fetch('obsidian/analytics-101.zip', {
      signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', cache:'no-cache'
    });
    if (!response.ok) throw new Error('Нет архива учебника');
    return response.arrayBuffer();
  }

  function download(blob, full) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = full ? 'analytics-101-personal.zip' : 'analytics-101-my-data.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  window.A101.personalObsidian = measure => {
    const form = $('vaultForm'), save = $('vaultSave'), status = $('vaultStatus');
    const notes = $('vaultNotes'), marks = $('vaultMarks'), progress = $('vaultProgress');
    const book = $('vaultBook'), only = $('vaultOnly');
    let pending;
    if (location.protocol==='file:') {
      book.disabled = true;
      only.checked = true;
      book.nextElementSibling.querySelector('small').textContent='Для загрузки учебника откройте кабинет на сайте';
    }
    const selected = () => ({
      notes:notes.checked && !notes.disabled, marks:marks.checked && !marks.disabled,
      progress:progress.checked && !progress.disabled
    });
    function update() {
      save.disabled = !!pending || !Object.values(selected()).some(Boolean);
      $('vaultNew').hidden = !book.checked;
      $('vaultUpdate').hidden = book.checked;
    }
    function show(s) {
      const stats = overview(s);
      const empty = !s.notes.length && !stats.marked.length && !stats.started;
      $('vaultEmpty').hidden = !empty;
      form.hidden = empty;
      for (const [el,enabled,count] of [[notes,s.notes.length,s.notes.length],
        [marks,stats.marked.length,stats.marked.length],[progress,stats.started,stats.done.length+' / '+all.length]]) {
        if (!enabled || el.disabled) el.checked = !!enabled;
        el.disabled = !enabled;
        $(el.id+'Count').textContent = count;
      }
      update();
      return stats;
    }
    form.onchange = () => {
      status.textContent = '';
      update();
    };
    form.onsubmit = async e => {
      e.preventDefault();
      if (pending || form.hidden) return;
      // Фиксируем выбор до перечитывания данных, если другая вкладка только что их изменила.
      const selection = selected(), full = book.checked;
      const s = measure(), stats = show(s);
      const current = selected();
      if (save.disabled || Object.keys(selection).some(key => selection[key]!==current[key])) {
        status.textContent = 'Данные изменились. Проверьте выбранные разделы и скачайте архив ещё раз.';
        return;
      }
      const controller = new AbortController();
      pending = controller;
      for (const field of form.querySelectorAll('fieldset')) field.disabled = true;
      update();
      status.textContent = full ? 'Загружаем учебник…' : 'Собираем архив…';
      const timeout = setTimeout(() => controller.abort(),45000);
      try {
        const files = build(s,stats,selection);
        const base = full ? await textbook(controller.signal) : null;
        if ($('obsidian').hidden) return;
        download(obsidianZip(files,base),full);
        status.textContent = 'Архив готов. Инструкция по открытию — ниже.';
      } catch {
        status.textContent = full
          ? 'Не удалось собрать архив с учебником. Проверьте соединение или выберите «Только мои данные».'
          : 'Не удалось собрать архив. Обновите страницу и попробуйте снова.';
      } finally {
        clearTimeout(timeout);
        pending = null;
        for (const field of form.querySelectorAll('fieldset')) field.disabled = false;
        update();
      }
    };
    return show;
  };
})();
