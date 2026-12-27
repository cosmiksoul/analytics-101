(() => {
  'use strict';
  const steps = [{"title":"Общий предок","body":"<p>Исходный запрос включает обе границы. При двух соседних интервалах талон на границе учитывается дважды.</p>","dur":5200},{"title":"Правка коллеги","body":"<p>Старший аналитик Нина исключает верхнюю границу. Теперь 19:00 относится только к следующему часу.</p>","dur":5200},{"title":"Ваша правка","body":"<p>Вы добавили группировку по часу. Условие BETWEEN пока по-прежнему включает оба конца.</p>","dur":5200},{"title":"Что потеряется","body":"<p>Если оставить только строку Нины, исчезнет группировка. Если оставить только вашу, вернётся лишний визит.</p>","dur":5200},{"title":"Единое правило","body":"<p>Сохраните оба сравнения и GROUP BY hour. Начало включено, конец исключён.</p>","dur":5200},{"title":"Три контрольных визита","body":"<p>Сравните 17:59, 18:00 и 19:00 с выбранным часом. В него попадёт только второй талон.</p>","dur":5200},{"title":"Два часа подряд","body":"<p>Расширьте интервал до 20:00. Теперь должны получиться две отдельные строки за 18 и 19 часов.</p>","dur":5200},{"title":"Проверка коллегой","body":"<p>Покажите Нине обе правки и контрольный результат. Отдельно укажите, что ещё нужно уточнить по рабочей выгрузке.</p>","dur":5200}];
  const parts = [{"n":"01","name":"Первые шаги","s":[0,1]},{"n":"02","name":"Изменения","s":[2,3]},{"n":"03","name":"Сверка","s":[4,5]},{"n":"04","name":"Результат","s":[6,7]}];
  const mint = '#66e2ce', gold = '#ffbd76', ink = '#edf4ff', muted = '#a4b7ce';
  const text = (x, y, label, size = 14, color = ink, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${label}</text>`;
  const rect = (x, y, w, h, color = '#162844', border = '#344863') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}" stroke="${border}"/>`;
  const scene = {
    parts, steps, info: 'Речной', hud: [], legend: '', aiNote: "Сравнение трёх версий report.sql. Время талона и завершения выдачи 18 мая по местным часам. Р1 — 17:59–18:05, Р2 — 18:00–19:03, Р3 — 19:00–19:09. Руководитель сети сравнивает визиты по часу получения талона. Нина меняет верхнюю границу, аналитик добавляет группировку по часу.",
    mount(root, api) {
      root.classList.add('tm4-sc');
      let last = '';
      return {render(k, progress) {
        const f = api.reduced() ? 1 : Math.min(1, progress * 2);
        const frame = k + ':' + Math.round(f * 48);
        if (last === frame) return;
        last = frame;
        let art = text(16, 23, 'Условие и группировка', 14, muted) + text(342, 23, '18:00–19:00', 14, muted, 'end');
        const lines = [
          ['Исходная строка', 'BETWEEN', '2 визита', 'Оба конца'],
          ['Версия Нины', '≥ начало · < конец', '1 визит', 'Без групп'],
          ['Ваша версия', 'BETWEEN + GROUP BY', '2 визита', 'Лишний талон'],
          ['Общий запрос', '≥ начало · < конец', '1 визит', 'По часам']
        ];
        for (const [i, values] of lines.entries()) {
          const y = 35 + i * 62;
          const show = i <= Math.min(k, 2) || (i === 3 && k >= 4);
          const active = k === i || (i === 3 && k >= 4);
          const accent = i === 3 ? mint : gold;
          art += rect(10, y, 340, 55, '#162844', active ? accent : '#344863');
          art += text(21, y + 20, values[0], 14, active ? accent : ink);
          if (!show) continue;
          art += text(21, y + 41, values[1].replace('<', '&lt;'), 13, muted);
          art += text(338, y + 20, values[2], 14, ink, 'end');
          art += text(338, y + 41, values[3], 13, active ? accent : muted, 'end');
        }
        const caption = ['Включены обе границы','Нина исключила 19:00','Часы разделены','Одной строки недостаточно','Сохраняем обе правки','17:59     18:00 ✓     19:00','До 20:00 · две строки','Проверка перед слиянием'][k];
        art += text(180, 312, caption, 15, k >= 4 ? mint : ink, 'middle');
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

  const visits = [
    ['Р1','17:59','18:05',6], ['Р2','18:00','19:03',63], ['Р3','19:00','19:09',9]
  ];
  const select = (field, end, inclusive) => visits.filter(v =>
    v[field] >= '18:00' && (inclusive ? v[field] <= end : v[field] < end));
  const table = chosen => '<div class="tm4-table"><div class="tm4-line"><b>Визит</b><span>Талон</span><span>Выдача</span><span>В отчёте</span></div>'
    + visits.map(v => '<div class="tm4-line' + (chosen.includes(v) ? ' tm4-in' : '') + '"><b>' + v[0] + '</b><span>' + v[1] + '</span><span>' + v[2] + '</span><span>' + (chosen.includes(v) ? 'Да' : 'Нет') + '</span></div>').join('') + '</div>';

  function lab(box) {
    return widget(box, 'Соберите общую строку', 'Выберите правило границы и решите, оставить ли группировку. Проверьте визиты за 18:00–19:00.',
      () => ({range:'both', group:'none'}), (s, id) => {
        if (id === 'both' || id === 'open') s.range = id;
        else s.group = id;
      }, s => {
        const open = s.range === 'open';
        const grouped = s.group === 'hour';
        const chosen = select(1, '19:00', !open);
        const controls = row('Граница', [['both','Оба конца включены'], ['open','Конец исключён']], s.range)
          + row('Группировка', [['none','Без группировки'], ['hour','По часу']], s.group);
        const sql = (open ? 'WHERE ticket_at >= :start AND ticket_at < :end' : 'WHERE ticket_at BETWEEN :start AND :end')
          + (grouped ? ' GROUP BY hour' : '') + ';';
        const note = open && grouped ? 'Обе правки сохранены. В час попал один визит Р2. Его длительность — 63 минуты.' :
          open ? 'Граница верна. Выбрали только Р2, но на двух часах потеряется разбивка.' :
          grouped ? 'Группировка есть, но талон в 19:00 попадёт в оба часа при таком же отборе следующего часа.' :
          'Исходная строка включает Р2 и Р3. Проверьте верхнюю границу и группировку.';
        return [controls + code(sql) + table(chosen), note];
      });
  }
  function test(box) {
    return widget(box, 'Проверьте соседние часы', 'Сравните время талона и завершения. Расширьте период до 20:00 и отключите группировку.',
      () => ({field:'ticket', end:'19', grouping:'hour'}),
      (s, id) => {
        if (['ticket','closed'].includes(id)) s.field = id;
        else if (['19','20'].includes(id)) s.end = id;
        else s.grouping = id;
      }, s => {
        const field = s.field === 'ticket' ? 1 : 2;
        const chosen = select(field, s.end + ':00', false);
        const controls = row('Время отбора', [['ticket','Талон'], ['closed','Завершение']], s.field)
          + row('До', [['19','19:00'], ['20','20:00']], s.end)
          + row('Группировка', [['hour','По часу'], ['none','Общий итог']], s.grouping);
        const groups = s.grouping === 'none' ? ['Итого'] : ['18', '19'].slice(0, s.end === '19' ? 1 : 2);
        const results = groups.map(hour => {
          const subset = chosen.filter(v => hour === 'Итого' || v[field].startsWith(hour));
          const avg = subset.reduce((sum, v) => sum + v[3], 0) / subset.length;
          return card(hour === 'Итого' ? hour : 'Час ' + hour, avg + ' мин', subset.map(v => v[0]).join(', '));
        }).join('');
        const note = field === 2 ? (s.grouping === 'none' ? 'По времени завершения в общий итог попал Р1, хотя талон выдан до 18:00.' : 'При выборе по завершению Р1 попал в 18-й час, хотя талон выдан раньше. Проверьте, куда попал Р2.') :
          s.end === '19' ? 'На одном часе общий итог совпадает с результатом группировки. Расширьте период.' :
          s.grouping === 'none' ? 'Получилось одно среднее за два часа. Без группировки сравнение часов невозможно.' :
          'Два часа, две строки. Р2 относится к 18-му часу, Р3 — к 19-му.';
        return [controls + table(chosen) + '<div class="tm4-cards">' + results + '</div>', note];
      });
  }

  window.PAGE = {
    id: 'team-4-3', short: 'TEAM-04', title: "Две правки одной строки",
    where: 'модуль «Аналитик в команде», тема 04 «Как работать с чужим кодом», урок 4.3',
    aiData: "Сравнение трёх версий report.sql. Время талона и завершения выдачи 18 мая по местным часам. Р1 — 17:59–18:05, Р2 — 18:00–19:03, Р3 — 19:00–19:09. Руководитель сети сравнивает визиты по часу получения талона. Нина меняет верхнюю границу, аналитик добавляет группировку по часу.",
    scene, widgets: {lab, test},
    code: {demo: {"title":"Описание запроса на слияние","badge":"Проверка коллегой","lang":"text","code":"Ветка by-hour → main\nСравниваем часы по времени выдачи талона.\nСохраняем правку Нины. Начало включаем, конец исключаем.\nПроверка на трёх талонах 17:59, 18:00 и 19:00.\nС 18:00 до 19:00 раньше входили Р2 и Р3. После правки остался Р2.\nЗа два часа получили две строки. Р2 — 63 минуты, Р3 — 9 минут.\nОсталось проверить часовой пояс рабочей выгрузки.","out":"Ответ Нины\nВижу обе правки. Сверю контрольный пример и границу при смене даты.","outLabel":"Ответ коллеги"}},
    questions: {
    q1: {"sec":"method","q":"Каким условием выбрать талоны за 18:00–19:00 без повторов на границе?","opts":[["Включить обе границы и затем убрать одинаковые номера"],["Включить 18:00 и исключить 19:00 из выборки",1],["Выбрать по времени завершения"]],"why":"При полуоткрытых интервалах каждый талон относится только к одному из соседних часов. Удаление повторов после расчёта не исправит средние. Время выдачи заказа может попасть в другой час."},
    q2: {"sec":"check","q":"Что показывает верхняя часть конфликта с меткой HEAD при git merge main из by-hour?","opts":[["Исходный текст общего предка"],["Общую строку после автоматического объединения"],["Текст из вашей текущей ветки by-hour",1]],"why":"HEAD относится к текущей ветке. Версия main показана ниже разделителя. Пока вы не разрешили конфликт, общей строки ещё нет."},
    q3: {"sec":"check","q":"Как заметить, что при слиянии исчезла группировка?","opts":[["Проверить два часа с разными средними",1],["Сравнить среднее одного часа со вчерашним отчётом"],["Подсчитать все визиты в таблице"]],"why":"За два часа ожидаются две строки. На одном часе результат без группировки может совпасть. Размер исходной таблицы от группировки не меняется."},
    q4: {"sec":"check","q":"Талон в 18:00, выдача в 19:03. Как учесть визит за 18-й час?","opts":[["Включить только время до конца часа и получить 60 минут"],["Включить весь визит с длительностью 63 минуты",1],["Перенести визит в 19-й час"]],"why":"Час определён временем талона. Длительность считаем до завершения выдачи. Обрезка занизит результат, а перенос поменяет правило выбора."},
    q5: {"sec":"check","q":"Как передать коллеге результат проверки границы?","opts":[["Указать имя ветки и номер коммита"],["Прислать снимок с итоговым средним без отдельных визитов"],["Показать три талона и состав выборки до и после",1]],"why":"По контрольным строкам коллега сможет повторить проверку. Имя ветки и один итог не объясняют, что произошло на границах."}
    },
    glossary: {
      t1: {"t":"Слияние","en":"Merge","d":"Объединение изменений двух линий истории в текущей ветке."},
      t2: {"t":"Конфликт","en":"Merge conflict","d":"Ситуация, в которой Git не может самостоятельно совместить изменения. Выбирают итоговый текст и проверяют его смысл."},
      t3: {"t":"Общий предок","en":"Common ancestor","d":"Коммит, который входит в историю обеих веток. В опыте это общий исходный вариант запроса."},
      t4: {"t":"Полуоткрытый интервал","en":"Half-open interval","d":"Здесь промежуток, в который входит начало, но не входит конец."},
      t5: {"t":"Запрос на слияние","en":"Pull request","d":"Предложение включить изменения одной ветки в другую. В нём описывают задачу, правку и результат проверки."}
    },
    materials: [["README.md","Как повторить конфликт в отдельной временной папке"],["practice.md","Условие и разбор"],["report.sql","Объединённый запрос"],["visits.csv","Три визита на границах часа"],["example.py","Сверка на SQLite и локальный опыт с Git"]],
    prompts: [["Проверить ответ Нине","Прочитайте моё объяснение выбора времени талона. Укажите, какой визит лучше всего показывает разницу между двумя отметками."],["Проверить описание правки","Я приведу текст своего запроса на слияние. Спросите меня о результатах проверки по двум часам и о том, что ещё может изменить вывод."]]
  };
})();
