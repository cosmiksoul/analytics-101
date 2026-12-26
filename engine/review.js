(() => {
  'use strict';
  const { quizzes, lessons, study } = window.A101;
  const { $, esc, read, save, subjects, count, label, sync, button, focus } = study;
  const key = 'a101-repeats';
  const intervals = [1,3,7,30];
  // Альтернативные условия DA 3.2. У каждого вопроса одна попытка и одно расписание.
  const examples = {
    'da-3-2:q1': {
      text: "У журнала «Маяк» есть только черновики. Редактор запросил список журналов и опубликованных статей. Что будет с «Маяком», если перенести условие о статусе из ON в WHERE?",
      code: "SELECT j.name, a.title\nFROM journals j\nLEFT JOIN articles a\n  ON a.journal_id = j.id\n AND a.status = 'published';",
      options: ['Исчезнет из отчёта', 'Останется с пустыми полями статьи', 'Попадёт в отчёт с каждым черновиком', 'Останется только с последним черновиком'],
      correct: 0,
      why: 'В ON условие ограничивало подбор статей. Опубликованных статей у «Маяка» нет, поэтому LEFT JOIN сохранял журнал с NULL справа. После переноса в WHERE к журналу присоединятся черновики, а фильтр отбросит их все.'
    },
    'da-3-2:q2': {
      text: 'В справочнике по одной строке для курсов A и B. В заявках на обучение стоят коды A, A, B, B, B, B, C. Сколько строк вернёт INNER JOIN по коду курса?',
      options: ['2', '7', '14', '6'],
      correct: 3,
      why: 'Для курса A найдутся две заявки, для B — четыре. Код C в справочнике отсутствует. Получается 2 + 4 = 6 пар строк.'
    },
    'da-3-2:q3': {
      text: 'Нужны все филиалы и их доставки за июнь. У одного филиала доставки были только в мае, у другого их ещё не было. Куда поместить проверку даты при LEFT JOIN, чтобы сохранить оба филиала?',
      options: ['В WHERE после соединения', 'В ON вместе с условием по номеру филиала', 'В WHERE, добавив «или дата равна NULL»', 'В WHERE, добавив «или месяц — май»'],
      correct: 1,
      why: 'В ON мы отбираем июньские доставки при поиске пар. Для обоих филиалов подходящих строк нет, и LEFT JOIN оставит их с NULL справа. Проверка на NULL в WHERE не спасёт первый филиал. К нему уже присоединились майские доставки, у которых дата заполнена.'
    },
    'da-3-2:q4': {
      text: 'В таблице камер есть номера 7, 8 и 9. В журнале ремонта в поле camera_id стоят 8 и NULL. Какие номера вернут два запроса?',
      code: 'SELECT id FROM cameras\nWHERE id NOT IN (\n  SELECT camera_id\n  FROM repairs\n);\n\nSELECT id FROM cameras c\nWHERE NOT EXISTS (\n  SELECT 1 FROM repairs r\n  WHERE r.camera_id = c.id\n);',
      options: ['Оба вернут 7 и 9', 'Первый вернёт 7 и 9, второй — ни одного', 'Первый не вернёт строк, второй вернёт 7 и 9', 'Оба вернут только 8'],
      correct: 2,
      why: 'Номер 8 есть в журнале. Для 7 и 9 сравнение с NULL даёт неопределённый результат, поэтому NOT IN не пропустит и их. NOT EXISTS проверяет, нашлась ли строка с равным номером. Такая строка есть только для 8.'
    },
    'da-3-2:q5': {
      text: 'В одном справочнике три размера футболок, в другом четыре цвета. Как получить все 12 сочетаний размера и цвета, даже если некоторые ещё не продавались?',
      options: ['Объединить два списка через UNION ALL', 'Сопоставить строки по их порядковым номерам', 'Сгруппировать продажи по размеру и цвету', 'Соединить справочники через CROSS JOIN'],
      correct: 3,
      why: 'CROSS JOIN сопоставит каждый из трёх размеров с каждым из четырёх цветов. Если начать с продаж, в выборке не окажется сочетаний, которые ещё никто не купил.'
    },
    'da-3-2:q6': {
      text: 'Билет за 400 ₽ оплатили двумя платежами, билет за 700 ₽ — одним. В таблице билетов по строке на билет, в таблице платежей — по строке на платёж. Какую сумму вернёт запрос?',
      code: 'SELECT SUM(t.price)\nFROM tickets t\nJOIN payments p\n  ON p.ticket_id = t.id;',
      options: ['1 100 ₽', '1 500 ₽', '1 800 ₽', '2 200 ₽'],
      correct: 1,
      why: 'У первого билета две пары с платежами. В обеих строках стоит полная цена билета. Запрос сложит 400 + 400 + 700 = 1 500 ₽. Чтобы получить выручку в 1 100 ₽, достаточно сложить цены в таблице этих двух билетов до соединения.'
    },
    'da-3-2:q7': {
      text: 'В штате десять человек. У директора и двух стажёров руководитель не указан. Остальные подчиняются директору. Номер сотрудника уникален. Сколько строк вернёт запрос?',
      code: 'SELECT e.id, m.id\nFROM staff e\nJOIN staff m\n  ON m.id = e.manager_id;',
      options: ['7', '1', '3', '10'],
      correct: 0,
      why: 'Слева в каждой паре сотрудник, справа его руководитель. Семь сотрудников найдут одну и ту же строку директора. У остальных троих manager_id равен NULL, поэтому пары для них нет.'
    }
  };
  // Местные календарные дни. Перевод часов не меняет интервал повторения.
  const day = () => {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  };
  const date = n => new Date(n * 86400000).toLocaleDateString('ru-RU', {day:'numeric', month:'long', timeZone:'UTC'});
  const amount = n => count(n, ['вопрос','вопроса','вопросов']);
  const module = $('reviewModule'), topic = $('reviewTopic'), filter = $('dueFilter');
  let session = [], attempt = 0, right = 0, due = [], visible = [], limit = 20;
  const state = (row, saved) => {
    const v = saved[row.key];
    if (v && Number.isInteger(v.step) && v.step >= 0 && v.step <= 5 && Number.isInteger(v.due)) return v;
    return {step:0, due:0};
  };
  const status = v => v.step === 5 ? 'done' : v.due > day() ? 'later' : 'due';
  const when = v => ({done:'Закреплено', later:'Повторить ' + date(v.due), due:'Пора повторить'})[status(v)];
  function collect() {
    const stats = new Map(), mistakes = [], saved = read(key, {});
    for (const [id, questions] of Object.entries(quizzes)) {
      const p = lessons[id], answers = read(id + '-answers', {});
      for (const [k, q] of Object.entries(questions)) {
        const a = answers[k];
        if (!Number.isInteger(a) || a < 0 || a >= q.options.length) continue;
        if (!stats.has(p.topic)) stats.set(p.topic, {p, n:0, wrong:0, due:0, done:0});
        const s = stats.get(p.topic);
        s.n++;
        if (a === q.correctId) continue;
        const row = {p, q, key:id + ':' + k};
        row.v = state(row,saved);
        mistakes.push(row);
        s.wrong++;
        if (status(row.v) === 'due') s.due++;
        if (status(row.v) === 'done') s.done++;
      }
    }
    return {stats, mistakes};
  }
  function showList() {
    $('reviewResults').textContent = visible.length ? amount(visible.length) : 'В этой группе нет вопросов.';
    $('reviewList').innerHTML = visible.slice(0,limit).map(({p,q,v},i) =>
      '<article class="mistake"><div><a href="' + p.file + '.html?from=review#' + q.section[0] + '">' + esc(label(p))
      + ' · ' + esc(p.title) + '</a><p>' + esc(q.text) + '</p><small>' + when(v) + '</small></div>'
      + '<button type="button" class="btn ghost small" data-retry="' + i + '">Повторить</button></article>').join('');
    $('moreErrors').hidden = limit >= visible.length;
  }
  function render() {
    if (!$('training').hidden) return;
    const {stats, mistakes} = collect();
    $('reviewScope').hidden = !stats.size;
    subjects(module,topic,[...stats.values()].map(s => s.p));
    const matches = p => (!module.value || p.module === module.value) && (!topic.value || p.topic === topic.value);
    const rows = mistakes.filter(r => matches(r.p));
    const groups = [...stats.values()].filter(s => matches(s.p));
    const answered = groups.reduce((sum,s) => sum + s.n,0);
    due = rows.filter(r => status(r.v) === 'due').sort((a,b) => a.v.due - b.v.due);
    const later = rows.filter(r => status(r.v) === 'later').sort((a,b) => a.v.due - b.v.due);
    const done = rows.length - due.length - later.length;
    $('planTitle').textContent = due.length ? 'Пора повторить ' + amount(due.length) :
      later.length ? 'На сегодня всё' : done ? 'Все вопросы закреплены' : answered ? 'Пока без ошибок' : 'Здесь появятся вопросы из уроков';
    $('planNote').textContent = !answered ? 'Откройте любой урок и ответьте на вопросы в разделе «Проверь себя».'
      : !rows.length ? 'Вы ответили верно на все вопросы в этой подборке.'
      : (later.length ? 'Ближайшее повторение — ' + date(later[0].v.due) + '. ' : '')
        + 'После каждого верного ответа интервал растёт от одного дня до трёх, семи и тридцати дней. При ошибке отсчёт начинается заново.';
    $('reviewStart').hidden = !due.length;
    $('tryLesson').hidden = !!rows.length;
    $('trainingSize').hidden = due.length <= 5;
    $('trainingSize').options[1].textContent = amount(Math.min(10,due.length));
    $('startReview').textContent = due.length <= 5 ? 'Начать повторение' : 'Начать';
    $('reviewCalendar').innerHTML = rows.length
      ? [['Сейчас', due.length], ['Позже',later.length], ['Закреплено',done]].map(([name,n]) =>
          '<div><b>' + n + '</b>' + name + '</div>').join('') : '';
    $('reviewStats').hidden = !stats.size;
    $('chapterStats').innerHTML = groups.map(s => '<div><b>' + esc(window.A101.modules[s.p.module])
      + ' · ' + esc(s.p.name) + '</b><span>Верно с первого раза — ' + (s.n - s.wrong) + ' из ' + s.n
      + '. К повторению — ' + s.due + '. Закреплено — ' + s.done + '.</span></div>').join('');
    $('mistakes').hidden = !rows.length;
    visible = rows.filter(r => filter.value === 'all' || status(r.v) === filter.value);
    showList();
  }
  function begin(items) {
    if (!items.length) return;
    session = items;
    attempt = right = 0;
    document.querySelector('.study-title').hidden = true;
    $('reviewHome').hidden = true;
    $('training').hidden = false;
    ask();
  }
  function finish() {
    $('training').hidden = true;
    document.querySelector('.study-title').hidden = false;
    $('reviewHome').hidden = false;
    session = [];
    render();
    focus($('planTitle'));
  }
  function schedule(item, correct) {
    const all = read(key, {}), v = state(item, all);
    // Внеплановая попытка не сокращает интервал. Первые ответы в уроках не перезаписываем.
    if (correct && status(v) !== 'due') return when(v);
    const step = correct ? v.step + 1 : 0;
    const next = {step, due: day() + (intervals[step - 1] || 0)};
    all[item.key] = next;
    if (!save(key, all)) return 'Ответ не сохранён';
    return correct ? when(next) : 'Вернёмся к вопросу в следующей тренировке';
  }
  function ask(useExample = false) {
    const body = $('reviewBody');
    $('sessionBar').max = session.length;
    $('sessionBar').value = attempt;
    if (attempt === session.length) {
      $('sessionProgress').textContent = 'Тренировка завершена';
      body.innerHTML = '<h2 tabindex="-1">Верных ответов — ' + right + ' из ' + attempt + '</h2>'
        + '<p>Расписание повторений обновлено.</p><button class="btn accent" type="button">К результатам</button>';
      body.querySelector('button').onclick = finish;
      focus(body.querySelector('h2'));
      return;
    }
    const item = session[attempt], {p} = item;
    const example = examples[item.key];
    const q = useExample && example ? example : item.q;
    const format = example ? (useExample ? 'Новый пример' : 'Вопрос из урока') : '';
    const switcher = example
      ? '<p class="study-actions"><button type="button" class="btn ghost" id="switchExample" aria-describedby="exampleHint">'
        + (useExample ? 'Вернуться к вопросу из урока' : 'Решить на новом примере') + '</button>'
        + '<small id="exampleHint">Для повторения достаточно ответить на один из двух вопросов.</small></p>'
      : '';
    $('sessionProgress').textContent = 'Вопрос ' + (attempt + 1) + ' из ' + session.length;
    body.innerHTML = '<p class="study-context">' + esc(label(p)) + ' · ' + esc(p.title)
      + (format ? ' · ' + format : '') + '</p>'
      + '<h2 tabindex="-1">' + esc(q.text) + '</h2>' + (q.code ? '<pre><code>' + esc(q.code) + '</code></pre>' : '')
      + switcher
      + '<div class="study-choices">' + q.options.map(button).join('') + '</div>'
      + '<a href="' + p.file + '.html?from=review#idea" target="_blank" rel="noopener">'
      + (useExample ? 'Открыть объяснение в уроке' : 'Открыть условие урока в новой вкладке') + '</a>'
      + '<div id="reviewFeedback" role="status"></div>';
    focus(body.querySelector('h2'));
    const toggle = $('switchExample');
    if (toggle) toggle.onclick = () => {
      if (!toggle.disabled && toggle.isConnected) ask(!useExample);
    };
    const choices = [...body.querySelectorAll('[data-choice]')];
    for (const option of choices) option.onclick = () => {
      if (option.disabled || !option.isConnected) return;
      if (toggle) toggle.disabled = true;
      const correct = Number(option.dataset.choice) === q.correct;
      if (correct) right++;
      choices.forEach((b, i) => {
        b.disabled = true;
        if (i === q.correct) b.classList.add('correct');
        else if (option === b) b.classList.add('incorrect');
      });
      const note = schedule(item,correct);
      const feedback = $('reviewFeedback');
      feedback.innerHTML = '<div class="review-answer"><b>' + (correct ? 'Верно' :
        'Правильный ответ — «' + esc(q.options[q.correct]) + '»') + '</b><p>' + esc(q.why) + '</p>'
        + '<a href="' + p.file + '.html?from=review#' + item.q.section[0] + '" target="_blank" rel="noopener">Раздел «'
        + esc(item.q.section[1]) + '» в уроке</a><p>' + esc(note) + '.</p></div>'
        + '<button type="button" class="btn accent">' + (attempt + 1 === session.length ? 'Посмотреть итог' : 'Дальше') + '</button>';
      feedback.querySelector('button').onclick = () => { attempt++; ask(); };
      $('sessionBar').value = attempt + 1;
      feedback.tabIndex = -1;
      focus(feedback);
    };
  }
  $('planTitle').tabIndex = -1;
  $('moreErrors').onclick = () => { limit += 20; showList(); };
  for (const c of [module,topic,filter,$('trainingSize')]) c.onchange = () => { limit = 20; render(); };
  $('reviewList').onclick = e => {
    const btn = e.target.closest('[data-retry]');
    if (btn) begin([visible[Number(btn.dataset.retry)]]);
  };
  $('startReview').onclick = () => begin(due.slice(0,Number($('trainingSize').value)));
  $('stopReview').onclick = finish;
  render();
  sync(render);
})();
