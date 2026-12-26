(() => {
  'use strict';
  const endpoint = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-survey';
  const byId = id => document.getElementById(id);
  const form = byId('surveyForm');
  const sections = [...form.querySelectorAll('[data-step]')];
  const stages = ['Цель и трудности', 'Что пригодится', 'Версия Pro', 'Опыт учёбы'];
  const goals = {
    first: 'Найти первую работу', work: 'Решить задачу на работе',
    switch: 'Сменить профессию', interview: 'Пройти собеседование',
    interest: 'Изучаю из интереса', explore: 'Пока присматриваюсь'
  };
  const formats = {
    video: ['Короткие видео к урокам', 'Посмотреть, как автор решает задачу шаг за шагом.'],
    progress: ['План занятий в кабинете', 'Следить за прогрессом по каждому навыку и видеть, что пора повторить.'],
    trainer: ['Тренажёр SQL и Python', 'Решать задачи по уровням и сразу видеть, на каких данных код даёт сбой.'],
    contest: ['Задачи с рейтингом', 'Решить общую задачу на одних и тех же данных и сравнить результаты.'],
    interview: ['Разборы собеседований', 'Попробовать решить кейс и узнать, что проверяет интервьюер.'],
    review: ['Проверка проекта', 'Получить от аналитика замечания к своей работе и доработать её для портфолио.'],
    group: ['Учёба в небольшой группе', 'Раз в неделю сдавать задание и обсуждать решения с другими учениками.'],
    own: ['Свой вариант', 'Предложить то, чего нет в списке.']
  };
  const outcomes = {
    finished: 'Прошёл до конца', active: 'Ещё занимаюсь', partial: 'Изучил только нужную часть',
    stopped: 'Начал и бросил', never: 'Такого курса у меня не было', skip: 'Не помню или не хочу отвечать'
  };
  let step = 0, sending = false, id;

  function choice(parent, type, name, value, title, detail) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    Object.assign(input, { type, name, value });
    const text = document.createElement('span');
    text.textContent = title;
    if (detail) {
      const small = document.createElement('small');
      small.textContent = detail;
      text.append(small);
    }
    label.append(input, text);
    byId(parent).append(label);
    return input;
  }
  for (const [value, title] of Object.entries(goals)) choice('goals', 'radio', 'goal', value, title);
  for (const [value, info] of Object.entries(formats)) choice('formats', 'checkbox', 'useful', value, ...info);
  for (const field of ['last_free', 'last_paid']) {
    byId(field).add(new Option('Выберите один вариант', ''));
    for (const [value, text] of Object.entries(outcomes)) byId(field).add(new Option(text, value));
  }
  const list = [...form.querySelectorAll('[name=useful]')];
  const selected = () => list.filter(x => x.checked).map(x => x.value);
  const priority = () => form.elements.priority.value;
  function updateList(changed) {
    if (changed === byId('none') && changed.checked) list.forEach(x => x.checked = false);
    if (changed?.name === 'useful') byId('none').checked = false;
    const values = selected();
    for (const x of list) x.disabled = !x.checked && values.length >= 3;
    byId('count').textContent = values.length === 3 ? 'Выбрано 3 из 3. Снимите отметку, чтобы заменить вариант.'
      : 'Выберите до трёх вариантов. Отмечено ' + values.length + ' из 3.';
    byId('ownField').hidden = !values.includes('own');
  }
  function updatePayment() {
    byId('paymentField').hidden = !selected().includes(priority());
    byId('priceField').hidden = byId('payment').value !== 'month';
  }
  function updatePriorities() {
    const prev = form.elements.priority?.value;
    const values = selected();
    byId('priorities').replaceChildren();
    byId('priorityTitle').textContent = values.length
      ? 'За что вы готовы заплатить в первую очередь?' : 'Какой вариант вам сейчас подходит?';
    byId('priceHint').textContent = values.length
      ? 'Выберите один вариант. Можно остаться на бесплатной версии.'
      : 'Если у вас есть своя идея, её можно добавить на предыдущем шаге.';
    for (const value of [...values, 'free', 'unsure']) {
      const title = value === 'free' ? 'Останусь на бесплатной версии'
        : value === 'unsure' ? 'Пока не знаю' : formats[value][0];
      const input = choice('priorities', 'radio', 'priority', value, title,
        value === 'own' ? byId('idea').value.trim() : '');
      input.checked = value === prev;
    }
    updatePayment();
  }
  const error = byId('pollError'), next = byId('pollNext'), back = byId('pollBack');
  function show(n, focus = true) {
    error.hidden = true;
    step = n;
    if (step === 2) updatePriorities();
    sections.forEach((s, i) => s.hidden = i !== step);
    form.querySelectorAll('.poll-track i').forEach((el, i) => el.classList.toggle('filled', i <= step));
    byId('pollStep').textContent = 'Шаг ' + (step + 1) + ' из ' + stages.length;
    byId('pollStage').textContent = stages[step];
    back.hidden = step === 0;
    next.textContent = step === 3 ? 'Отправить ответы' : 'Дальше';
    if (focus) {
      sections[step].querySelector('h2').focus({ preventScroll: true });
      form.closest('.poll-panel').scrollIntoView({ block: 'start' });
    }
  }
  form.addEventListener('change', ({target}) => {
    if (step === 1) updateList(target);
    if (target.name === 'priority') {
      byId('price').value = byId('payment').value = '';
    }
    if (step === 2) updatePayment();
  });
  form.addEventListener('input', () => { error.hidden = true; });
  back.onclick = () => { if (!sending && step > 0) show(step - 1); };

  function warn(message, control) {
    error.textContent = message;
    error.hidden = false;
    control?.focus();
    error.scrollIntoView({ block: 'nearest' });
    return false;
  }
  function safeText(field) {
    return !/@|https?:\/\/|www\.|(?:\d[\s().+-]*){9}/i.test(field.value)
      || warn('Уберите из комментария контакты, ссылки и длинные номера.', field);
  }
  const amount = () => byId('price').value.trim().replace(',', '.');
  function valid() {
    if (step === 0) {
      if (!form.elements.goal.value) return warn('Выберите цель учёбы.', form.elements.goal[0]);
      if (!byId('obstacle').value) return warn('Укажите, что помешало продолжить учёбу.', byId('obstacle'));
      return safeText(byId('experience'));
    }
    if (step === 1) {
      const values = selected();
      if (!values.length && !byId('none').checked) return warn('Выберите хотя бы один ответ.', list[0]);
      if (values.includes('own')) {
        if (!byId('idea').value.trim()) return warn('Опишите свой вариант.', byId('idea'));
        return safeText(byId('idea'));
      }
    }
    if (step === 2) {
      if (!priority()) return warn('Выберите один из вариантов.', form.elements.priority[0]);
      if (!byId('paymentField').hidden) {
        if (!byId('payment').value) return warn('Выберите удобный способ оплаты.', byId('payment'));
        if (byId('payment').value === 'month' && (!/^\d{1,3}(\.\d{1,2})?$/.test(amount())
          || Number(amount()) <= 0 || Number(amount()) > 999)) {
          return warn('Введите сумму от 0,01 до 999 долларов или выберите бесплатную версию.', byId('price'));
        }
      }
    }
    if (step === 3) {
      for (const field of ['last_free', 'last_paid', 'motivator']) {
        if (!byId(field).value) return warn('Выберите ответ на каждый вопрос.', byId(field));
      }
    }
    return true;
  }
  function answers() {
    const useful = selected(), paid = useful.includes(priority());
    const payment = paid ? byId('payment').value : priority();
    return {
      goal: form.elements.goal.value, obstacle: byId('obstacle').value,
      experience: byId('experience').value.trim(), useful,
      idea: useful.includes('own') ? byId('idea').value.trim() : '',
      priority: paid ? priority() : null, payment,
      monthly_usd: payment === 'month' ? Number(amount()) : null,
      last_free: byId('last_free').value, last_paid: byId('last_paid').value,
      motivator: byId('motivator').value
    };
  }
  async function post(data) {
    const response = await fetch(endpoint, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(data),
      signal:AbortSignal.timeout(16000)
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !valid()) return;
    if (step < 3) return show(step + 1);
    if (location.origin !== new URL(byId('pollOnline').href).origin) {
      byId('pollOnline').hidden = false;
      return warn('Из этой копии учебника отправить ответы нельзя. Пройдите опрос на сайте курса.');
    }
    sending = next.disabled = back.disabled = true;
    error.hidden = true;
    next.textContent = 'Отправляем…';
    const data = answers();
    const controls = sections[3].querySelectorAll('select');
    controls.forEach(el => el.disabled = true);
    try {
      id ||= crypto.randomUUID();
      const {ticket, until} = await post({id});
      if (!ticket || !until || (await post({id, ticket, until, answers:data})).ok !== true) throw new Error();
      window.dispatchEvent(new Event('a101-survey-sent'));
      form.hidden = true;
      byId('receipt').textContent = id;
      byId('pollDone').hidden = false;
      byId('pollDone').querySelector('h2').focus();
    } catch (e) {
      sending = next.disabled = back.disabled = false;
      controls.forEach(el => el.disabled = false);
      next.textContent = 'Повторить отправку';
      warn(e.message === '429' ? 'Слишком много попыток. Попробуйте через 15 минут.'
        : 'Не удалось подтвердить отправку. Ответы остались на странице. Проверьте соединение и попробуйте ещё раз.');
    }
  });
  updateList();
  show(0, false);
  form.hidden = false;
})();
