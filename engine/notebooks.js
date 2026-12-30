(() => {
  const $ = id => document.getElementById(id);
  const modules = window.A101.modules;
  const lessons = new Map();
  for (const mod of modules) {
    $('guideModule').add(new Option(mod.name, mod.key));
    for (const topic of mod.topics) {
      for (const lesson of topic.lessons) lessons.set(lesson.id, {mod, topic, lesson});
    }
  }

  const goals = {
    hint: {
      request: 'Помоги мне сделать первый шаг. Если данных мало, спроси, чего не хватает. Задай один наводящий вопрос и дождись моего ответа. Не раскрывай решение.',
      tip: 'Вставьте в чат условие задачи и напишите, где застряли.'
    },
    review: {
      request: 'Проверь моё рассуждение по шагам. Сначала назови допущения. Если найдёшь ошибку, остановись на первой и предложи мне её исправить. Если всё верно, объясни почему.',
      tip: 'Добавьте в чате условие, свои шаги и результат.'
    },
    practice: {
      request: 'Придумай похожую задачу с другими числами или примером. Дай все исходные данные и задай один вопрос. Дождись моей попытки, затем проверь решение.',
      tip: 'Уточните в чате, какой приём хотите отработать.'
    }
  };
  let goal = 'hint';
  const moduleSelect = $('guideModule');
  const lessonSelect = $('guideLesson');
  const prompt = $('guidePrompt');
  const status = $('guideStatus');
  const example = 'bi-11-3';
  const agentGoal = $('agentGoal');
  let folder = false;

  function agentPrompt() {
    const {mod,lesson} = lessons.get(lessonSelect.value);
    const title = mod.name + ' · ' + lesson.num + ' ' + lesson.title;
    const path = 'lessons/' + lesson.id + '.md';
    const url = window.A101.courseUrl;
    const goal = agentGoal.value;
    $('agentLessonInfo').hidden = goal !== 'lesson';
    $('agentLessonTitle').textContent = title + ' · сменить урок';
    $('agentMarkdown').href = 'agents/' + path;
    $('agentContext').hidden = goal !== 'review';
    $('agentModeTip').textContent = folder
      ? 'Распакуйте ZIP в отдельную папку и откройте её в приложении, где работает агент. Скопируйте запрос и вставьте его в чат.'
      : 'Вставьте запрос в чат с агентом, который умеет открывать ссылки. Если у него нет доступа к сайту, выберите «Из папки».';
    const intro = folder ? 'Открой AGENTS.md в папке учебника «Аналитика 101».'
      : 'Используй учебник «Аналитика 101». Путеводитель по курсу — ' + url + 'llms.txt';
    const tasks = {
      route: 'Уточни мою цель, опыт и сколько времени я могу заниматься. Дождись ответа, выбери подходящий маршрут и открой его оглавление. Предложи три ближайших урока со ссылками. Объясни, почему стоит начать с них.',
      lesson: 'Разбери со мной урок «' + title + '». Прочитай ' + (folder ? path : url + 'agents/' + path) +
        '\nОбъясни идею на примере из урока. Укажи раздел, задай один вопрос и дождись моей попытки.',
      review: 'Используй только переданный мной файл analytics-101-context.json. Если файла нет, попроси его прикрепить. Сопоставь идентификаторы уроков с каталогом. Предложи, что повторить и где продолжить. Задавай по одному вопросу и жди моей попытки.'
    };
    $('agentPrompt').value = intro + '\n' + tasks[goal] +
      '\nЕсли материал недоступен, скажи об этом и попроси нужный файл.';
    $('agentStatus').textContent = '';
  }

  function updatePrompt() {
    const {mod, lesson} = lessons.get(lessonSelect.value);
    const sample = lesson.id === example && goal === 'hint';
    const question = sample ? 'Я путаю порог отправки письма и порог восстановления. Как понять, с чем сравнить долю отмен в 14 часов? Задай один наводящий вопрос без готового ответа.' : goals[goal].request;
    prompt.value = mod.name + ', урок ' + lesson.num + ' «' + lesson.title + '».\n' + question;
    $('guideTip').textContent = (sample ? 'В этом примере можно уточнить, какой порог вы выбрали.' : goals[goal].tip) +
      ' Для чата вне NotebookLM добавьте фрагмент урока.';
    status.textContent = '';
  }

  function showLesson(id) {
    const {mod, topic, lesson} = lessons.get(id);
    if (lessons.get(lessonSelect.value)?.mod !== mod) {
      lessonSelect.replaceChildren();
      for (const t of mod.topics) {
        const group = document.createElement('optgroup');
        group.label = t.name;
        for (const p of t.lessons) group.append(new Option(p.num + ' ' + p.title, p.id));
        lessonSelect.append(group);
      }
    }
    moduleSelect.value = mod.key;
    lessonSelect.value = id;
    $('guideNotebook').hidden = !topic.url;
    if (topic.url) $('guideNotebook').href = topic.url;
    else $('guideNotebook').removeAttribute('href');
    $('guideReturn').href = lesson.file + '.html';
    updatePrompt();
    agentPrompt();
  }
  const query = new URLSearchParams(location.search).get('lesson');
  if (lessons.has(query)) agentGoal.value = 'lesson';
  if (new URLSearchParams(location.search).get('goal') === 'review') agentGoal.value = 'review';
  showLesson(lessons.has(query) ? query : example);
  if (query && !lessons.has(query)) status.textContent = 'Такого урока нет в программе. Для примера выбран урок BI 11.3.';
  moduleSelect.addEventListener('change', () => {
    agentGoal.value = 'lesson';
    const mod = modules.find(m => m.key === moduleSelect.value);
    showLesson(mod.topics[0].lessons[0].id);
  });
  lessonSelect.addEventListener('change', () => {
    agentGoal.value = 'lesson';
    showLesson(lessonSelect.value);
  });
  agentGoal.onchange = agentPrompt;

  function switches(selector, onSelect) {
    const buttons = document.querySelectorAll(selector);
    for (const button of buttons) button.addEventListener('click', () => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      onSelect(button);
    });
  }
  switches('[data-goal]', button => {
    goal = button.dataset.goal;
    updatePrompt();
  });
  switches('[data-agent-mode]', button => {
    folder = button.dataset.agentMode === 'folder';
    agentPrompt();
  });
  const firstVerdict = $('guideVerdict').textContent;
  switches('[data-threshold]', button => {
    const threshold = Number(button.dataset.threshold);
    $('guideLimit').textContent = threshold + '%';
    document.querySelector('.ai-scale').style.setProperty('--limit', threshold / 20 * 100 + '%');
    $('guideVerdict').textContent = 12 < threshold
      ? firstVerdict
      : 'Нет. В 14 часов доля осталась выше 10%. Уведомления отключены, поэтому в 15 часов письма не будет.';
  });
  async function copyRequest(node, feedback) {
    try {
      await navigator.clipboard.writeText(node.value);
      feedback.textContent = 'Запрос скопирован. Вставьте его в выбранный чат.';
    } catch {
      node.focus();
      node.select();
      feedback.textContent = 'Текст выделен. Скопируйте его вручную и вставьте в чат.';
    }
  }
  $('guideCopy').onclick = () => copyRequest(prompt, status);
  $('agentCopy').onclick = () => copyRequest($('agentPrompt'), $('agentStatus'));
  document.querySelector('.ai-case .ai-switch').hidden = false;
  $('guideBuilder').hidden = false;
})();
