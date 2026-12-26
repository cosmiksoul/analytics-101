(() => {
  'use strict';
  const endpoint = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-survey';
  const byId = id => document.getElementById(id);
  try {
    const ref = new URL(document.referrer);
    if (new URL('.',ref).href === new URL('.',location.href).href &&
        /\/[a-z0-9_-]+\.html$/i.test(ref.pathname) && !/\/(survey|course)\.html$/i.test(ref.pathname)) {
      byId('pollReturn').href = new URL(ref.pathname,location.href).href;
      byId('pollReturn').hidden = false;
    }
  } catch { /* No course referrer. */ }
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
    progress: ['Расширенный план занятий', 'Дополнить бесплатный прогресс личным планом повторения навыков.'],
    trainer: ['Дополнительный тренажёр SQL и Python', 'Новые задачи по уровням с разбором данных, на которых код даёт сбой.'],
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
  let step = 0, sending = false, id, pending, savedSelection, finished = false;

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
  const priority = () => form.elements.priority?.value || '';
  const countText = () => 'Выбрано ' + selected().length + ' из 3. Снимите отметку или выберите замену.';
  function closeReplacement() {
    pending = null;
    byId('replaceField').hidden = true;
  }
  function replaceWith(value) {
    const target = list.find(x => x.value === value);
    if (!pending || !target) return;
    target.checked = false;
    list.find(x => x.value === pending).checked = true;
    closeReplacement();
    updateList();
  }
  function offerReplacement(value) {
    pending = value;
    const options = byId('replaceOptions');
    options.replaceChildren();
    for (const old of selected()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn ghost';
      button.textContent = formats[old][0];
      button.onclick = () => replaceWith(old);
      options.append(button);
    }
    byId('replaceField').hidden = false;
    options.querySelector('button').focus();
  }
  function restoreSelection() {
    if (!savedSelection) return;
    byId('none').checked = false;
    list.forEach(x => x.checked = savedSelection.includes(x.value));
    savedSelection = null;
    updateList();
  }
  function updateList(changed) {
    closeReplacement();
    if (changed === byId('none')) {
      if (changed.checked) {
        savedSelection = selected();
        list.forEach(x => x.checked = false);
      } else if (savedSelection) {
        restoreSelection();
        return;
      }
    }
    if (changed?.name === 'useful') {
      if (changed.checked && selected().length > 3) {
        changed.checked = false;
        offerReplacement(changed.value);
        return;
      }
      byId('none').checked = false;
      savedSelection = null;
    }
    const values = selected();
    byId('count').textContent = values.length === 3 ? countText()
      : 'Выберите до трёх вариантов. Отмечено ' + values.length + ' из 3.';
    byId('countEnd').textContent = byId('count').textContent;
    byId('ownField').hidden = !values.includes('own');
    byId('undoField').hidden = !byId('none').checked || !savedSelection?.length;
  }
  function updatePayment() {
    byId('paymentField').hidden = !selected().includes(priority());
    byId('priceField').hidden = byId('payment').value !== 'month';
  }
  function updatePriorities() {
    const prev = form.elements.priority?.value;
    const values = selected();
    byId('priorities').replaceChildren();
    for (const value of [...values, 'free', 'unsure']) {
      const title = value === 'free' ? 'Останусь на бесплатной версии'
        : value === 'unsure' ? 'Пока не знаю' : formats[value][0];
      const input = choice('priorities', 'radio', 'priority', value, title,
        value === 'own' ? byId('idea').value.trim() : formats[value]?.[1] || '');
      input.checked = value === prev;
    }
    updatePayment();
  }
  const error = byId('pollError'), next = byId('pollNext'), back = byId('pollBack');
  function updateMotivator() {
    const paid = byId('last_paid').value, free = byId('last_free').value;
    const hidden = paid === 'never' && free === 'never';
    const money = byId('motivator').querySelector('[value="money"]');
    byId('motivatorField').hidden = hidden;
    money.disabled = paid === 'never';
    if (hidden || (money.disabled && byId('motivator').value === 'money')) byId('motivator').value = '';
  }
  function show(n, focus = true) {
    error.hidden = true;
    step = n;
    if (step === 2) updatePriorities();
    if (step === 3) updateMotivator();
    sections.forEach((s, i) => s.hidden = i !== step);
    const skipPrice = step === 3 && byId('none').checked;
    form.querySelectorAll('.poll-track i').forEach((el, i) => {
      el.hidden = skipPrice && i === 2;
      el.classList.toggle('filled', i <= step);
    });
    byId('pollStep').textContent = skipPrice ? 'Шаг 3 из 3' : 'Шаг ' + (step + 1) + ' из ' + stages.length;
    byId('pollStage').textContent = stages[step];
    back.hidden = step === 0;
    next.textContent = step === 3 ? 'Отправить ответы' : 'Дальше';
    if (focus) {
      sections[step].querySelector('h2').focus({ preventScroll: true });
      form.closest('.poll-panel').scrollIntoView({ block: 'start' });
    }
  }
  // Only the step is stored in browser history. Answers remain in the form.
  history.replaceState({surveyStep: 0}, '');
  function go(n) {
    history.pushState({surveyStep: n}, '');
    show(n);
  }
  window.addEventListener('popstate', event => {
    if (finished) return;
    if (sending) {
      history.forward();
      return;
    }
    let n = event.state?.surveyStep;
    if (!Number.isInteger(n) || n < 0 || n > 3) return;
    if (n > step && (!valid() || n !== (step === 1 && byId('none').checked ? 3 : step+1))) {
      history.back();
      return;
    }
    show(n);
  });
  form.addEventListener('change', ({target}) => {
    if (step === 1) updateList(target);
    if (target.name === 'priority') {
      byId('price').value = byId('payment').value = '';
    }
    if (step === 2) updatePayment();
    if (target.id === 'last_paid' || target.id === 'last_free') updateMotivator();
  });
  byId('replaceCancel').onclick = closeReplacement;
  byId('undoNone').onclick = restoreSelection;
  form.addEventListener('input', () => { error.hidden = true; });
  back.onclick = () => { if (!sending && step > 0) history.back(); };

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
      for (const field of ['last_free', 'last_paid']) {
        if (!byId(field).value) return warn('Выберите ответ на каждый вопрос.', byId(field));
      }
      if (!byId('motivatorField').hidden && !byId('motivator').value)
        return warn('Выберите причину возвращения к занятиям.', byId('motivator'));
    }
    return true;
  }
  function answers() {
    const useful = selected(), paid = useful.includes(priority());
    const payment = byId('none').checked ? 'no_interest' : paid ? byId('payment').value : priority();
    return {
      goal: form.elements.goal.value, obstacle: byId('obstacle').value,
      experience: byId('experience').value.trim(), useful,
      idea: useful.includes('own') ? byId('idea').value.trim() : '',
      priority: paid ? priority() : null, payment,
      monthly_usd: payment === 'month' ? Number(amount()) : null,
      last_free: byId('last_free').value, last_paid: byId('last_paid').value,
      motivator: byId('motivatorField').hidden ? 'not_applicable' : byId('motivator').value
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
    if (step < 3) return go(step === 1 && byId('none').checked ? 3 : step + 1);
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
      finished = true;
      form.hidden = true;
      byId('receipt').textContent = id;
      byId('pollDone').hidden = false;
      byId('pollDone').querySelector('h2').focus();
      // После отправки «Назад» должно возвращать на страницу, с которой пришёл читатель.
      history.go(data.payment === 'no_interest' ? -2 : -3);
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
