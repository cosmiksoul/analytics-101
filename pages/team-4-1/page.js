(() => {
  'use strict';
  const steps = [{"title":"Вчера и сегодня","body":"<p>В письме коллеги 9 минут. При повторном запуске вы получили 12,5. Сначала найдите инструкцию.</p>","dur":5200},{"title":"Дерево проекта","body":"<p>В README.md указано, где найти запись запуска. Запрос report.sql сохранён в истории проекта.</p>","dur":5200},{"title":"Два текста запроса","body":"<p>Версия A учитывает выдачи до 19:00. В версии B Нина убрала это ограничение.</p>","dur":5200},{"title":"Два набора строк","body":"<p>В первую выгрузку вошли пять визитов. В следующей появилась задержавшаяся запись Р6.</p>","dur":5200},{"title":"Повторите вчерашний запуск","body":"<p>В версии A на вчерашних данных четыре визита. Их среднее время равно 9 минутам.</p>","dur":5200},{"title":"Обновите только данные","body":"<p>Запрос остался прежним, но теперь к четырём визитам добавился Р6. Среднее выросло до 10,2 минуты.</p>","dur":5200},{"title":"Смените только запрос","body":"<p>На вчерашней выгрузке версия B добавляет Р5. Теперь в расчёте пять визитов, в среднем по 12 минут.</p>","dur":5200},{"title":"Четыре сочетания","body":"<p>Сегодняшние 12,5 минуты получаются при версии B и новой выгрузке. Теперь можно объяснить оба изменения.</p>","dur":5200}];
  const parts = [{"n":"01","name":"Первые шаги","s":[0,1]},{"n":"02","name":"Изменения","s":[2,3]},{"n":"03","name":"Сверка","s":[4,5]},{"n":"04","name":"Результат","s":[6,7]}];
  const mint = '#66e2ce', gold = '#ffbd76', ink = '#edf4ff', muted = '#a4b7ce';
  const text = (x, y, label, size = 14, color = ink, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${label}</text>`;
  const rect = (x, y, w, h, color = '#162844', border = '#344863') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}" stroke="${border}"/>`;
  const scene = {
    parts, steps, info: 'Речной', hud: [], legend: '', aiNote: "Пункт «Речной». Вчерашняя выгрузка содержит визиты Р1–Р5, сегодняшняя ещё и Р6. Обе версии отбирают талоны за 14 мая с 18:00 до 19:00. Версия A дополнительно требует выдачи строго до 19:00. Р5 (18:52–19:16) есть в обеих выгрузках, Р6 (18:30–18:45) — только в новой.",
    mount(root, api) {
      root.classList.add('tm4-sc');
      let last = '';
      return {render(k, progress) {
        const f = api.reduced() ? 1 : Math.min(1, progress * 2);
        const frame = k + ':' + Math.round(f * 48);
        if (last === frame) return;
        last = frame;
        let art = rect(10, 10, 340, 107);
        art += text(24, 33, 'Речной /', 15, mint);
        art += '<path d="M37 44V99M37 56H55M37 78H55M37 99H55" stroke="#647994" fill="none"/>';
        art += text(63, 61, 'README.md', 14, k === 1 ? mint : ink);
        art += text(63, 83, 'report.sql', 14, k === 2 ? mint : ink);
        art += text(63, 104, 'Выгрузка', 14, k === 3 ? gold : ink);
        art += text(334, 61, 'Журнал запусков', 13, muted, 'end');
        art += text(334, 83, k >= 2 ? 'A и B' : 'История Git', 13, muted, 'end');
        art += text(334, 104, k >= 3 ? '15 и 16 мая' : 'Вне Git', 13, muted, 'end');
        art += text(170, 143, '15 мая', 14, muted, 'middle') + text(287, 143, '16 мая', 14, muted, 'middle');
        const cells = [['9 мин', '4 визита'], ['10,2 мин', '5 визитов'], ['12 мин', '5 визитов'], ['12,5 мин', '6 визитов']];
        const active = k - 4;
        for (const [i, values] of cells.entries()) {
          const left = 113 + i % 2 * 117;
          const top = 154 + Math.floor(i / 2) * 70;
          const show = i <= active;
          const border = i === active ? (i % 2 ? gold : mint) : '#344863';
          art += rect(left, top, 111, 63, '#162844', border);
          art += text(left + 55, top + 26, show ? values[0] : '—', 18, show ? border === '#344863' ? ink : border : muted, 'middle');
          if (show) art += text(left + 55, top + 48, values[1], 13, muted, 'middle');
        }
        art += text(14, 179, 'Версия A', 14) + text(14, 200, 'До 19:00', 13, muted);
        art += text(14, 249, 'Версия B', 14) + text(14, 270, 'Вся смена', 13, muted);
        const caption = ['9 или 12,5 минуты?', 'Найдите запись запуска', 'Проверьте версию SQL', 'Проверьте дату выгрузки',
          'Вчерашний результат', 'Изменились только данные', 'Изменился только запрос', 'Сегодняшний результат'][k];
        art += text(180, 311, caption, 15, ink, 'middle');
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
    ['Р1', '18:02', '18:08', 6], ['Р2', '18:12', '18:20', 8],
    ['Р3', '18:25', '18:35', 10], ['Р4', '18:39', '18:51', 12],
    ['Р5', '18:52', '19:16', 24], ['Р6', '18:30', '18:45', 15]
  ];
  const choose = state => visits.filter(([id, , closed]) =>
    (state.date === '16' || id !== 'Р6') && (state.version === 'B' || closed < '19:00'));
  function lab(box) {
    return widget(box, 'Повторите запуск Нины', 'Начните с сегодняшнего результата. Меняйте только один параметр за раз.', () => ({version:'B', date:'16'}),
      (s, id) => { if (id === 'A' || id === 'B') s.version = id; else s.date = id; },
      s => {
        const selected = choose(s);
        const sum = selected.reduce((total, visit) => total + visit[3], 0);
        const average = String(sum / selected.length).replace('.', ',');
        const controls = row('Версия SQL', [['A','A · до 19:00'], ['B','B · итоги смены']], s.version)
          + row('Выгрузка', [['15','15 мая'], ['16','16 мая']], s.date);
        const names = selected.map(visit => visit[0]).join(', ');
        const result = card('Среднее', average + ' мин', sum + ' мин ÷ ' + selected.length)
          + card('Вошли в расчёт', names, 'Пункт «Речной», 14 мая');
        const explanation = {
          A15: 'Совпало с письмом Нины. Р5 завершился после 19:00, а Р6 ещё не было в выгрузке.',
          A16: 'В новой выгрузке появился Р6. Р5 есть в обеих выгрузках, но версия A исключает его из-за выдачи в 19:16.',
          B15: 'Вчерашние данные и новый запрос. Теперь в расчёте есть Р5, но ещё нет Р6.',
          B16: 'Теперь вошли и Р5, и Р6. Это сегодняшний запуск.'
        };
        return [controls + '<div class="tm4-cards">' + result + '</div>', explanation[s.version + s.date]];
      });
  }
  function test(box) {
    return widget(box, 'Проследите один визит', 'Выберите строку. Сравните результаты всех четырёх запусков по одному номеру.', () => ({id:'Р1'}),
      (s, id) => { s.id = id; }, s => {
        const visit = visits.find(v => v[0] === s.id);
        const controls = row('Визит', [['Р1','Р1'], ['Р5','Р5'], ['Р6','Р6']], s.id);
        const result = ['A','B'].flatMap(version => ['15','16'].map(date => {
          const included = choose({version,date}).includes(visit);
          return card(version + ' · ' + date + ' мая', included ? 'Входит' : 'Нет', included ? visit[3] + ' мин' : 'Вне расчёта');
        })).join('');
        const reason = {Р1:'Обычный визит. Он есть в обеих выгрузках и успел завершиться до 19:00.',
          Р5:'Р5 есть в обеих выгрузках. Он завершился в 19:16, поэтому входит только в версию B.',
          Р6:'Обе версии учтут этот визит, когда запись появится. Вчерашняя выгрузка его не содержит.'};
        return [controls + code('Талон ' + visit[1] + ' · выдача ' + visit[2]) + '<div class="tm4-cards">' + result + '</div>', reason[s.id]];
      });
  }

  window.PAGE = {
    id: 'team-4-1', short: 'TEAM-04', title: "Как воспроизвести вчерашний отчёт",
    where: 'модуль «Аналитик в команде», тема 04 «Как работать с чужим кодом», урок 4.1',
    aiData: "Пункт «Речной». Вчерашняя выгрузка содержит визиты Р1–Р5, сегодняшняя ещё и Р6. Обе версии отбирают талоны за 14 мая с 18:00 до 19:00. Версия A дополнительно требует выдачи строго до 19:00. Р5 (18:52–19:16) есть в обеих выгрузках, Р6 (18:30–18:45) — только в новой.",
    scene, widgets: {lab, test},
    code: {demo: {"title":"Инструкция для повторного расчёта","badge":"Запись в журнале","lang":"text","code":"Запуск Нины 15 мая 2026 года · Речной · визиты за 14 мая\nРевизия A · report.sql · выгрузка visits-15.csv\nМестное время, UTC+03:00. Границы 18:00 и 19:00.\nВ выборке талоны с 18:00 до 19:00 и выдачи до 19:00.\nСверить номера Р1–Р4, сумму минут и среднее.","out":"4 визита · 36 минут · среднее 9 минут\nР5 есть в выгрузке. Версия A исключает его, так как заказ выдали в 19:16.","outLabel":"Результат проверки"}},
    questions: {
    q1: {"sec":"method","q":"Какая проверка покажет влияние только новой выгрузки?","opts":[["Сравнить результаты A на двух выгрузках",1],["Сравнить вчерашний запуск A с сегодняшним запуском B"],["Сравнить A и B на вчерашней выгрузке"]],"why":"При неизменном SQL меняется только набор строк. Сравнение двух запусков сразу меняет оба условия. Две версии на одной выгрузке показывают влияние запроса."},
    q2: {"sec":"check","q":"В письме указан коммит, но нет ссылки на данные. Что даст история Git?","opts":[["Список визитов, доступных Нине вчера"],["Текст запроса на момент создания коммита",1],["Время поступления каждой строки в таблицу"]],"why":"В репозитории сохранён запрос. Выгрузка хранится отдельно, поэтому история кода не содержит состава строк или времени их поступления."},
    q3: {"sec":"check","q":"По какой причине Р5 вошёл в итог при переходе от A к B?","opts":[["Инженер данных добавила его только в новую выгрузку"],["Автор отчёта поменяла время выдачи талона"],["Исчезло условие о завершении до 19:00",1]],"why":"В обеих выгрузках у Р5 одинаковые отметки. Убрали ограничение по завершению, поэтому визит стал учитываться в B."},
    q4: {"sec":"check","q":"Какая отметка в UTC соответствует 18:30 при UTC+03:00?","opts":[["15:30",1],["18:30"],["21:30"]],"why":"Чтобы перевести местное время в UTC, вычтите три часа. 18:30 оставило бы сдвиг без учёта, а 21:30 получилось бы при сложении."},
    q5: {"sec":"check","q":"Среднее совпало со снимком экрана, но номера визитов другие. Как поступить?","opts":[["Зафиксировать успешный повтор, ведь совпало главное число"],["Запросить состав строк и параметры запуска",1],["Запросить округлённое среднее"]],"why":"Одинаковое среднее возможно у разных групп. Округление скроет ещё больше различий. Сначала выясните, какие строки и параметры использовал коллега."}
    },
    glossary: {
      t1: {"t":"Репозиторий","en":"Repository","d":"Папка проекта с файлами и историей изменений, которую хранит Git."},
      t2: {"t":"Коммит","en":"Commit","d":"Сохранённое состояние проекта с идентификатором, автором и сообщением."},
      t3: {"t":"Срез данных","en":"Snapshot","d":"Сохранённый набор записей, доступных на определённый момент."},
      t4: {"t":"Контрольный пример","en":"Test fixture","d":"Небольшой набор данных с заранее известным результатом для проверки расчёта."},
      t5: {"t":"Параметр","en":"Parameter","d":"Значение, которое задают при запуске запроса. Для выбора часа нужны дата и границы интервала."}
    },
    materials: [["README.md","Инструкция и журнал запусков"],["practice.md","Условие и разбор"],["report.sql","Запрос из самостоятельного задания"],["visits-15.csv","Пять визитов в первой выгрузке"],["visits-16.csv","Шесть визитов после обновления"],["example.py","Проверка четырёх сочетаний на SQLite"]],
    prompts: [["Проверить инструкцию","Прочитайте мою инструкцию для повторения отчёта. Назовите первое недостающее сведение и задайте вопрос тому, кто может его уточнить."],["Найти отличие","Я приведу два контрольных результата. Помогите отделить влияние версии SQL от влияния выгрузки. Учитывайте только указанные строки."]]
  };
})();
