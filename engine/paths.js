(() => {
  'use strict';
  const { study, routes, lessons } = window.A101;
  const { $, esc, read, save, ids, count, duration, label, sync, button, focus } = study;
  const storage = 'a101-path-starts';
  const keys = Object.keys(routes);
  const preferred = () => read('a101-path', '');
  const active = () => [location.hash.slice(1), preferred(), keys[0]].find(k => keys.includes(k));
  let key, route, start, answers;
  const titles = stages => stages.flatMap(s => s.ids);
  const minutes = list => list.reduce((sum,p) => sum + p.minutes,0);
  function setStart(i) {
    save(storage, {...read(storage,{}), [key]:i});
    save('a101-path', key);
    render();
    focus($('pathTitle'));
  }
  function render() {
    key = active();
    route = routes[key];
    const done = ids();
    const reading = window.A101.continuation(lessons, done, key);
    start = reading.start;
    const symbols = {analyst:'book',product:'route',bi:'list',engineer:'cases',science:'map',ai:'sql',manager:'user'};
    $('pathMenu').innerHTML = keys.map(k => {
      const row = routes[k], all = titles(row.stages).map(id => lessons[id]);
      return '<a href="#' + k + '"' + (k === key ? ' aria-current="true"' : '') + '>' + CourseUI.icon(symbols[k] || 'book') + '<b>' + esc(row.title)
        + '</b><small>' + count(all.length) + ' · ' + duration(minutes(all)) + '</small></a>';
    }).join('');
    $('pathSelect').value = key;
    $('pathTitle').textContent = route.title;
    $('pathDownload').href = 'download.html#path-' + key;
    $('pathLead').textContent = route.lead;
    $('diagnostic').hidden = true;
    $('pathOverview').hidden = false;
    const {active:all, left, url, selected, continuing, previous} = reading;
    $('pathTotals').textContent = count(all.length) + ' · ' + duration(minutes(all)) + ' чтения';
    $('pathTotals').hidden = all.length !== left.length;
    $('pathTrack').innerHTML = route.stages.map((s,i) => {
      const n = s.ids.filter(id => done.has(id)).length;
      return '<button type="button" data-stage="' + i + '" class="' + (i < start ? 'skipped' : '')
        + '" aria-controls="stage-' + i + '" aria-label="Этап ' + (i+1) + '. ' + esc(s.title + '. Пройдено ' + n + ' из ' + s.ids.length)
        + '" title="' + esc(s.title) + '"><span><i style="width:' + 100*n/s.ids.length + '%"></i></span>' + (i+1) + '</button>';
    }).join('');
    $('pathProgress').hidden = all.length === left.length;
    $('pathProgress').textContent = 'Пройдено ' + (all.length-left.length) + ' из ' + all.length
      + (left.length ? '. Осталось ' + duration(minutes(left)) + ' чтения.' : '. Маршрут завершён.');
    const next = $('followPath');
    next.href = url;
    const lesson = reading.next;
    const action = continuing ? 'Текущий урок' : all.length === left.length ? 'Первый урок' : 'Следующий урок';
    $('pathNext').innerHTML = lesson
      ? action + ' · ' + esc(label(lesson)) + '<strong>' + esc(lesson.title) + '</strong>'
      : 'Выберите задание по пройденной теме.';
    $('leavePath').hidden = selected !== key;
    $('pathStatus').textContent = '';
    window.A101.showPrevious(reading, selected === key || all.includes(previous));
    next.textContent = !left.length ? 'Перейти к практике' : !continuing && all.length === left.length ? 'Начать маршрут' : 'Продолжить маршрут';
    $('pathNote').innerHTML = start ? 'Начало с этапа ' + (start+1) + '. Пропущенные уроки не отмечены пройденными. '
      + '<button type="button" class="study-link" id="resetStart">Вернуть все этапы</button>'
      : 'Короткая проверка поможет выбрать, с какого этапа начать. По одному вопросу на этап.';
    if (start) $('resetStart').onclick = () => setStart(0);
    const current = Math.max(start, route.stages.findIndex(s => s.ids.includes(reading.next?.id)));
    if (left.length) $('pathTrack').children[current].setAttribute('aria-current','step');
    $('stages').innerHTML = route.stages.map((s,i) => {
      const n = s.ids.filter(id => done.has(id)).length;
      return '<details class="path-unit' + (i < start ? ' skipped' : '') + '" id="stage-' + i + '"'
        + (current === i ? ' open' : '') + '><summary><span>' + (i+1) + '</span><b>' + esc(s.title) + '</b>'
        + '<small>' + (i < start ? 'Пропущен' : n + ' / ' + s.ids.length) + '</small></summary>'
        + s.ids.map(id => {
          const p = lessons[id];
          return '<a href="' + reading.href(p) + '"' + (p === lesson ? ' aria-current="step"' : '')
            + (done.has(id) ? ' class="done"' : '') + '>'
            + '<small>' + (done.has(id) ? '✓ ' : '') + esc(label(p)) + '</small>' + esc(p.title)
            + '<span>' + duration(p.minutes) + '</span></a>';
        }).join('') + (i === start ? '' : '<button type="button" class="study-link" data-begin="' + i
        + '">Начать с этого этапа</button>') + '</details>';
    }).join('');
  }
  function diagnostic() {
    const n = answers.length, stages = route.stages;
    const box = $('diagnosticBody');
    $('diagnosticBar').max = stages.length;
    $('diagnosticBar').value = n;
    if (n === stages.length) {
      const missed = stages.map((s,i) => i).filter(i => answers[i] !== stages[i].correct);
      const target = missed[0] ?? stages.length-1;
      $('diagnosticProgress').textContent = 'Верно ' + (n - missed.length) + ' из ' + n;
      box.innerHTML = '<h3 tabindex="-1">' + (missed.length ? 'Начните с этапа ' : 'Попробуйте последний этап ') + (target+1)
        + ' «' + esc(stages[target].title) + '»</h3><p>'
        + (missed.length ? 'Здесь встретился первый вопрос, который стоит разобрать.' :
          'Вы ответили верно на все вопросы. На последнем этапе можно проверить навыки на практике.')
        + ' Ранние этапы останутся доступны. Отметки о пройденных уроках не изменятся.</p>'
        + '<div class="study-actions"><button type="button" id="applyStart" class="btn accent">Начать с этапа ' + (target+1)
        + '</button><button type="button" id="applyAll" class="btn ghost">Весь маршрут</button></div>'
        + stages.map((s,i) => '<details class="study-help"><summary>' + (missed.includes(i) ? 'Повторить' : 'Верно')
          + ' · ' + esc(s.title) + '</summary><p>' + esc(s.question) + '</p><b>' + esc(s.options[s.correct])
          + '</b><p>' + esc(s.reason) + '</p></details>').join('');
      $('applyStart').onclick = () => setStart(target);
      $('applyAll').onclick = () => setStart(0);
    } else {
      const stage = stages[n];
      $('diagnosticProgress').textContent = 'Вопрос ' + (n+1) + ' из ' + stages.length;
      box.innerHTML = '<h3 tabindex="-1">' + esc(stage.question) + '</h3><div class="study-choices">'
        + stage.options.map(button).join('') + '</div><button type="button" class="study-link" data-choice="-1">Пока не знаю</button>';
      for (const b of box.querySelectorAll('[data-choice]')) b.onclick = () => {
        answers.push(Number(b.dataset.choice)); diagnostic();
      };
    }
    focus(box.querySelector('h3'));
  }
  $('leavePath').onclick = () => {
    // Без явного выбора старые профили определяют маршрут по полю last.path.
    const {path, ...last} = read('a101-last', {});
    if (path && !save('a101-last', last)) return;
    if (!save('a101-path', '')) return;
    render();
    $('pathStatus').textContent = 'Маршрут отключён. Прогресс сохранён. Чтобы вернуться, откройте урок из этого маршрута.';
    $('pathStatus').focus({preventScroll:true});
  };
  $('diagnose').onclick = () => {
    $('pathOverview').hidden = true;
    $('diagnostic').hidden = false;
    answers = [];
    diagnostic();
  };
  $('cancelTest').onclick = () => { render(); focus($('pathTitle')); };
  $('pathMain').addEventListener('click', e => {
    const sel = e.target.closest('[data-stage]');
    if (sel) {
      const d = $('stage-' + sel.dataset.stage);
      d.open = true;
      focus(d.querySelector('summary'));
    }
    const begin = e.target.closest('[data-begin]');
    if (begin) setStart(Number(begin.dataset.begin));
    const link = e.target.closest('a');
    if (link && new URL(link.href).searchParams.get('path') === key) save('a101-path', key);
  });
  for (const k of keys) $('pathSelect').add(new Option(routes[k].title,k));
  $('pathSelect').onchange = () => { location.hash = $('pathSelect').value; };
  const choose = () => { render(); focus($('pathTitle')); };
  window.addEventListener('hashchange', choose);
  $('pathMenu').onclick = e => {
    if (e.target.closest('a')?.hash === location.hash) choose();
  };
  sync(() => { if ($('diagnostic').hidden) render(); });
  render();
})();
