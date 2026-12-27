(() => {
  'use strict';
  const steps = [{"title":"Общий снимок","body":"<p>Вы начинаете с той же версии, что и ваша коллега Нина. В общей ветке main пока один исходный коммит.</p>","dur":5200},{"title":"Своя ветка","body":"<p>Создайте by-hour. Оба имени пока указывают на один коммит.</p>","dur":5200},{"title":"Рабочая правка","body":"<p>Группировка по часу появилась в report.sql. Нового коммита ещё нет.</p>","dur":5200},{"title":"Тест и выгрузка","body":"<p>В рабочей папке три изменённых или новых файла. Для проверки нужны только два.</p>","dur":5200},{"title":"Состав индекса","body":"<p>Вы случайно подготовили все три файла. Пока можно исправить состав будущего снимка.</p>","dur":5200},{"title":"Уберите CSV","body":"<p>Снимите подготовку visits.csv. В рабочей папке файл останется.</p>","dur":5200},{"title":"Две линии","body":"<p>Нина сохранила свою правку в main. Ваш новый коммит в by-hour содержит запрос и проверку.</p>","dur":5200},{"title":"Передача коллеге","body":"<p>Коммит уже существует локально. Чтобы Нина увидела его на сервере, ветку нужно передать отдельно.</p>","dur":5200}];
  const parts = [{"n":"01","name":"Первые шаги","s":[0,1]},{"n":"02","name":"Изменения","s":[2,3]},{"n":"03","name":"Сверка","s":[4,5]},{"n":"04","name":"Результат","s":[6,7]}];
  const mint = '#66e2ce', gold = '#ffbd76', ink = '#edf4ff', muted = '#a4b7ce';
  const text = (x, y, label, size = 14, color = ink, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${label}</text>`;
  const rect = (x, y, w, h, color = '#162844', border = '#344863') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}" stroke="${border}"/>`;
  const scene = {
    parts, steps, info: 'Речной', hud: [], legend: '', aiNote: "Учебный репозиторий. В ветке by-hour нужно сохранить report.sql и check.sql. Локальный visits.csv должен остаться на диске. В задании на сравнение версий visits.csv не отслеживается, а ORDER BY hour добавили в report.sql после git add.",
    mount(root, api) {
      root.classList.add('tm4-sc');
      let last = '';
      return {render(k, progress) {
        const f = api.reduced() ? 1 : Math.min(1, progress * 2);
        const frame = k + ':' + Math.round(f * 48);
        if (last === frame) return;
        last = frame;
        let art = rect(10, 10, 340, 140);
        art += text(24, 34, 'История проекта', 15, muted);
        art += text(24, 71, 'main', 14, mint);
        art += '<path d="M114 66H309" stroke="#516781" stroke-width="2"/>';
        art += '<circle cx="114" cy="66" r="8" fill="#66e2ce"/>';
        art += text(114, 51, 'Старт', 13, muted, 'middle');
        if (k >= 1) {
          art += text(24, 117, 'by-hour', 14, gold);
          art += '<path d="M114 66Q130 112 165 112H309" stroke="#ffbd76" stroke-width="2" fill="none"/>';
          art += text(223, 134, k < 6 ? 'Без новых коммитов' : 'Ваша правка', 13, gold, 'middle');
        }
        if (k >= 6) {
          art += '<circle cx="278" cy="66" r="8" fill="#66e2ce"/><circle cx="278" cy="112" r="8" fill="#ffbd76"/>';
          art += text(278, 51, 'Нина', 13, mint, 'middle');
        }
        art += text(20, 178, 'Изменения в папке', 14, muted) + text(340, 178, k >= 6 ? 'В коммите' : 'В индексе', 14, muted, 'end');
        const files = ['report.sql','check.sql','visits.csv'];
        for (const [i, file] of files.entries()) {
          const y = 190 + i * 36;
          const available = k >= (i === 0 ? 2 : 3);
          const included = k >= 4 && (i < 2 || k === 4);
          art += rect(12, y, 336, 31, '#14243a', included ? mint : '#344863');
          art += text(24, y + 21, available ? file : '—', 14, available ? ink : muted);
          art += text(334, y + 21, included ? 'Да' : available ? 'Нет' : '—', 14, included ? mint : gold, 'end');
        }
        const label = ['Начало работы','Создана отдельная ветка','Изменён запрос','Проверяем три файла','Лишняя выгрузка','В индексе два файла','Снимок готов','Ветка пока локальная'][k];
        art += text(180, 315, label, 15, ink, 'middle');
        root.innerHTML = `<svg role="img" aria-label="${steps[k].title}. ${steps[k].body.slice(3, -4)}" viewBox="0 0 360 328">${art}</svg>`;
      }};
    }
  };

  const row = (label, items, selected) => `<div class="tm4-row" role="group" aria-label="${label}"><strong>${label}</strong>${items.map(([id, title, disabled]) =>
    `<button type="button" data-choice="${id}" aria-pressed="${id === selected}" ${disabled ? 'disabled' : ''}>${title}</button>`).join('')}</div>`;
  const card = (name, value, note = '') => `<div class="tm4-card"><small>${name}</small><b>${value}</b><span>${note}</span></div>`;
  const code = value => '<pre class="tm4-code">' + value.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre>';
  function widget(box, title, prompt, initial, change, view) {
    box.innerHTML = `<div class="block-hd"><span class="t">${title}<i>опыт</i></span>
      <button type="button" class="btn ghost small" data-reset>Сбросить</button></div>
      <div class="tm4-work"><p>${prompt}</p><div class="tm4-result"></div></div>
      <div class="tm4-feedback" role="status"></div>`;
    const content = box.querySelector('.tm4-result');
    const status = box.querySelector('.tm4-feedback');
    let state = initial();
    function draw() {
      const [html, note] = view(state);
      content.innerHTML = html;
      status.textContent = note;
    }
    box.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.hasAttribute('data-reset')) state = initial();
      else if (button.dataset.choice) change(state, button.dataset.choice);
      else return;
      draw();
      if (button.dataset.choice) {
        const next = content.querySelector('[data-choice="' + button.dataset.choice + '"]');
        if (next && !next.disabled) next.focus({preventScroll: true});
      }
    });
    draw();
    return {describe: () => [title, content.innerText, status.textContent].join('. ')};
  }

  function lab(box) {
    const initial = () => ({branch:false, edited:false, checked:false, index:[], commit:false});
    function change(s, choice) {
      if (choice === 'branch') s.branch = true;
      if (choice === 'query') s.edited = true;
      if (choice === 'test') s.checked = true;
      if (choice === 'stage') s.index = ['report.sql', 'check.sql', 'visits.csv'];
      if (choice === 'remove') s.index = s.index.filter(name => name !== 'visits.csv');
      if (choice === 'commit') { s.commit = true; s.index = []; }
    }
    function view(s) {
      const bad = s.index.includes('visits.csv');
      const controls = row('Действия', [
        ['branch','Создать by-hour',s.branch],
        ['query','Добавить GROUP BY',!s.branch || s.edited],
        ['test','Добавить проверку',!s.edited || s.checked],
        ['stage','Подготовить всё',!s.checked || s.commit || s.index.length > 0],
        ['remove','Убрать CSV из индекса',!bad],
        ['commit','Создать коммит',bad || s.index.length !== 2]
      ]);
      const work = ['report.sql', ...(s.checked ? ['check.sql'] : []), 'visits.csv'];
      const names = items => items.length ? items.join(', ') : 'Нет файлов';
      const cards = card('Рабочая папка', names(work), s.edited ? 'Запрос с GROUP BY hour' : 'Исходный запрос')
        + card('Изменения в индексе', names(s.index), bad ? 'Лишняя выгрузка' : 'Подготовленные изменения')
        + card(s.branch ? 'Ветка by-hour' : 'Ветка main', s.commit ? 'Новый коммит' : 'Исходный коммит',
          s.commit ? 'report.sql, check.sql' : 'report.sql');
      const note = s.commit ? 'Готово. В коммите только SQL и проверка. Ветка локальная, CSV остался на диске.' :
        bad ? 'В индекс попала выгрузка. Снимите её подготовку до создания коммита.' :
        s.index.length ? 'Проверьте два файла. CSV остался в рабочей папке. Теперь можно создать коммит.' :
        s.checked ? 'Проверка добавлена. Попробуйте подготовить все файлы и проверьте список.' :
        s.edited ? 'В запросе появилась группировка. Добавьте проверку на трёх визитах.' :
        s.branch ? 'Вы на новой ветке. Добавьте группировку по часу талона.' : 'Сначала создайте ветку от main. Выгрузка уже лежит рядом с запросом.';
      return [controls + '<div class="tm4-cards">' + cards + '</div>', note];
    }
    return widget(box, 'Подготовьте снимок', 'Создайте ветку и подготовьте файлы. Перед коммитом найдите лишний файл в индексе.', initial, change, view);
  }
  function test(box) {
    const initial = () => ({staged:false, view:'work'});
    return widget(box, 'Что покажут две команды Git', 'В индексе есть группировка и проверка. В рабочем запросе вы уже добавили сортировку. Сравните выводы до и после повторного добавления.',
      initial, (s, id) => { if (id === 'add') s.staged = true; else s.view = id; }, s => {
        const commands = row('Сравнить', [['work','git diff'], ['index','git diff --staged']], s.view)
          + row('Подготовка', [['add','git add report.sql',s.staged]]);
        const diff = s.view === 'work' ? s.staged ? 'Нет изменений' : '-WHERE ticket_at BETWEEN :start AND :end GROUP BY hour;\n+WHERE ticket_at BETWEEN :start AND :end GROUP BY hour\n+ORDER BY hour;' :
          'report.sql\n-SELECT COUNT(*) AS visits,\n+SELECT strftime(\'%H\', ticket_at) AS hour,\n+       COUNT(*) AS visits,\n-WHERE ticket_at BETWEEN :start AND :end;\n+WHERE ticket_at BETWEEN :start AND :end GROUP BY hour' + (s.staged ? '\n+ORDER BY hour;' : ';') + '\n\ncheck.sql · новый файл';
        const note = s.view === 'work' ? s.staged ? 'Индекс теперь совпадает с рабочим запросом.' :
          'Сортировка видна только в рабочей копии. В индекс она ещё не попала.' :
          s.staged ? 'В подготовленном снимке есть и группировка, и сортировка, и проверка.' :
          'В индексе сохранились группировка и проверка. Сортировки здесь пока нет.';
        return [commands + code(diff), note];
      });
  }

  window.PAGE = {
    id: 'team-4-2', short: 'TEAM-04', title: "Как сохранить свою правку в Git",
    where: 'модуль «Аналитик в команде», тема 04 «Как работать с чужим кодом», урок 4.2',
    aiData: "Учебный репозиторий. В ветке by-hour нужно сохранить report.sql и check.sql. Локальный visits.csv должен остаться на диске. В задании на сравнение версий visits.csv не отслеживается, а ORDER BY hour добавили в report.sql после git add.",
    scene, widgets: {lab, test},
    code: {demo: {"title":"Проверка состава снимка","badge":"Терминал","lang":"text","code":"git status --short\ngit diff --staged --name-only\ngit commit -m \"Разбить визиты по часу талона для сравнения смен\"\ngit show --stat HEAD","out":"A  check.sql\nM  report.sql\n?? visits.csv\n\ncheck.sql\nreport.sql\n\nВ снимке изменены два файла. visits.csv остался в папке.","outLabel":"Результат проверки"}},
    questions: {
    q1: {"sec":"method","q":"Что сделать, если новый visits.csv уже попал в индекс?","opts":[["Удалить CSV из рабочей папки"],["Выполнить git restore --staged -- visits.csv",1],["Создать коммит, а затем убрать CSV в следующем снимке"]],"why":"Для нового файла эта команда снимает подготовку и сохраняет локальную копию. Удалять файл с диска не нужно. Если сделать коммит, выгрузка останется в истории."},
    q2: {"sec":"check","q":"Какая команда покажет подготовленную правку запроса?","opts":[["git diff --staged",1],["git diff"],["git status --short"]],"why":"Подготовленную разницу сравнивают с последним коммитом. Обычный diff показывает ещё не подготовленные изменения. Короткий статус перечисляет файлы."},
    q3: {"sec":"check","q":"Вы сохранили новый текст после git add. Какой вариант войдёт в обычный коммит?","opts":[["Последняя версия из рабочей папки"],["Начальный текст из ветки main"],["Версия, подготовленная через git add",1]],"why":"Индекс хранит снимок на момент подготовки. Последняя правка в рабочем файле попадёт в коммит после повторного добавления. Состояние main этого не меняет."},
    q4: {"sec":"check","q":"Что означает строка ?? visits.csv в коротком статусе?","opts":[["Файл подготовлен для включения в следующий снимок"],["Git пока не отслеживает этот файл в проекте",1],["Выгрузка уже попала в предыдущий коммит"]],"why":"Два вопросительных знака обозначают неотслеживаемый файл. Для подготовленного нового файла Git покажет A в первой позиции."},
    q5: {"sec":"check","q":"Вы сделали коммит в by-hour и больше ничего не предпринимали. Почему коллега не видит правку на сервере?","opts":[["Коммит остался в вашей локальной ветке",1],["Git автоматически удалил правку после проверки"],["Коллега должна обновить отчёт"]],"why":"В этом примере вы работали только локально. Сохранение файла и коммит не пересылают изменения на сервер. Проверка не удаляет снимок."}
    },
    glossary: {
      t1: {"t":"Рабочая копия","en":"Working tree","d":"Файлы проекта на диске, в которых вы вносите изменения."},
      t2: {"t":"Ветка","en":"Branch","d":"Имя, указывающее на последний коммит отдельной линии истории."},
      t3: {"t":"Индекс","en":"Index","d":"Подготовленное состояние файлов, которое Git сохранит в следующем обычном коммите."},
      t4: {"t":"Разница","en":"Diff","d":"Сравнение двух версий, показывающее добавленные и удалённые строки."},
      t5: {"t":"Коммит","en":"Commit","d":"Снимок подготовленного состояния проекта с сообщением и ссылкой на предыдущую историю."}
    },
    materials: [["README.md","Безопасный запуск учебного сценария"],["practice.md","Условие и разбор"],["report.sql","Запрос с группировкой по часам"],["check.sql","Учебные визиты и ожидаемые результаты"],["example.py","Изолированный опыт с Git и SQLite"]],
    prompts: [["Проверить коммит","Я пришлю список подготовленных файлов и сообщение. Проверьте, сможет ли коллега понять цель изменения и найти случайно добавленную выгрузку."],["Разобрать diff","Я приведу два вывода Git. Задайте мне вопрос о том, какие два состояния сравнивает каждый вывод. Затем проверьте мой ответ."]]
  };
})();
