// Reminders belong to the account. Do not include their settings or codes in local progress.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const endpoint = document.currentScript.dataset.endpoint;
  const account = $('syncEntry');
  if (!account || !endpoint || !['http:', 'https:'].includes(location.protocol)) return;

  const plane = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
    fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    <path d="M21 3 2 11l7 3 3 7 9-18Z M9 14 21 3"/></svg>`;
  account.insertAdjacentHTML('beforebegin', `<button type="button" class="btn ghost small" id="reminderEntry"
    aria-haspopup="dialog" aria-controls="reminderDialog" title="Настроить напоминания в Telegram">
    ${plane}<span>Напоминания<span> в Telegram</span></span></button>`);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="reminderDialog" aria-labelledby="reminderTitle">
    <header><h2 id="reminderTitle" tabindex="-1">Напоминания в Telegram</h2>
      <button type="button" id="reminderClose" aria-label="Закрыть">×</button></header>
    <form id="reminderForm"></form>
    <form id="reminderLogin"></form>
    <div class="rm-footer"></div>
    <p id="reminderStatus" role="status"></p>
    <p id="reminderError" role="alert"></p>
  </dialog>`);
  const entry = $('reminderEntry'), dialog = $('reminderDialog'), form = $('reminderForm');
  const loginForm = $('reminderLogin'), footer = dialog.querySelector('.rm-footer');
  const status = $('reminderStatus'), error = $('reminderError');
  const token = () => {
    try { return JSON.parse(localStorage.getItem('a101-cloud-v1'))?.token; }
    catch { return null; }
  };
  const messages = {
    expired:'Сеанс закончился. Войдите в аккаунт снова.',
    credentials:'Проверьте пароль от аккаунта учебника.',
    invalid:'Проверьте дни, время и часовой пояс.',
    code:'Код неверен или срок его действия истёк. Проверьте код или получите новый.',
    linked:'Чат уже привязан. Отправьте /stop боту, чтобы сменить аккаунт.',
    limit:'Слишком много попыток. Подождите немного и попробуйте снова.',
    unavailable:'Не удалось связаться с сервисом напоминаний. Попробуйте ещё раз.',
    blocked:'Чат отвязан. Разблокируйте бота в Telegram и подключите его заново.',
    complete:'Все уроки маршрута пройдены. Выберите новый маршрут в учебнике.'
  };
  const button = (name, label, style='ghost', type='button') =>
    `<button type="${type}" class="btn ${style}" data-remind="${name}">${label}</button>`;
  const privacy = '<a href="privacy.html#telegram" target="_blank" rel="noopener">Как хранятся данные</a>';
  let active, session, focusLogin;

  function show(markup) {
    status.textContent = error.textContent = '';
    loginForm.replaceChildren();
    footer.replaceChildren();
    form.innerHTML = markup;
    dialog.scrollTop = 0;
    $('reminderTitle').focus({preventScroll:true});
  }
  function guest() {
    show(`<p>Бот пришлёт ссылку на урок, где вы остановились. Войдите в аккаунт, чтобы бот видел ваш прогресс на разных устройствах.</p>
      ${button('login','Войти','accent')}${button('signup','Создать аккаунт')}`);
  }
  function unlinked() {
    show(`<p>В выбранные дни бот пришлёт ссылку на урок, где вы остановились. Он использует последний прогресс, сохранённый в облаке.</p>
      <p class="rm-note">После привязки можно отдельно разрешить вход через Telegram. Для этого понадобится пароль от учебника.</p>
      <p class="rm-note">Для напоминаний учебник сохранит номер чата и расписание. ${privacy}</p>
      ${button('link','Подключить Telegram','accent')}${button('code','У меня есть код')}`);
  }
  function confirmCode(link) {
    show(`${link ? `<p>Откройте бота и нажмите «Запустить». Бот пришлёт код для привязки чата.</p>
      <a id="reminderTelegram" class="btn accent" target="_blank" rel="noopener noreferrer">${plane}Открыть Telegram</a>` : ''}
      <label>Код из Telegram
        <input name="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="6" pattern="[0-9]{6}" placeholder="000000">
      </label>
      <p class="rm-note">Ссылка и код действуют 10 минут. Вводите код только в своём аккаунте. Никому его не передавайте.</p>
      ${button('confirm','Подтвердить привязку','accent','submit')}${button('link','Получить новую ссылку','rm-text')}`);
    if (link) $('reminderTelegram').href = link;
    else form.elements.code.focus();
  }
  const weekdays = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
  function loginSettings(binding,enabled) {
    if(!binding)return;
    loginForm.innerHTML=`<h3>Вход через Telegram</h3>
      <p class="rm-note">${enabled?'Включён. Бот попросит сверить код и подтвердить вход на новом устройстве. При отключении входа напоминания сохранятся.':
        'Выключен. Если разрешить вход без пароля, любой человек с доступом к привязанному чату сможет войти в ваш аккаунт.'}</p>
      ${enabled?'':`<label>Пароль от учебника<input type="password" required autocomplete="current-password" name="password"></label>`}
      ${button('loginSetting',enabled?'Отключить вход':'Разрешить вход','ghost','submit')}`;
    loginForm.onsubmit=event=>{
      event.preventDefault();
      const fields={binding,enabled:!enabled};
      if(!enabled){
        fields.password=loginForm.elements.password.value;
        loginForm.elements.password.value='';
      }
      request('telegram-login',fields);
    };
  }
  function settings(data, first=false) {
    const days = data.days?.length ? data.days : [1,3,5];
    show(`<label class="rm-toggle">Присылать напоминания<input type="checkbox" role="switch" name="enabled"></label>
      <fieldset><legend>Дни недели</legend><div class="rm-days">${weekdays.map((day,i) =>
        `<label><input type="checkbox" name="days" value="${i+1}" aria-label="${day}"${days.includes(i+1)?' checked':''}>
          <span>${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]}</span></label>`).join('')}</div></fieldset>
      <div class="rm-when">
        <label>Время<input type="time" name="time" required></label>
        <label>Часовой пояс<select name="timezone" required></select></label>
      </div>
      <p class="rm-note">Бот выберет урок по прогрессу в облаке. При выходе из аккаунта расписание сохранится. В чате отправьте /pause, чтобы приостановить напоминания, и /resume, чтобы возобновить их. Команда /stop отвяжет чат и отключит вход через Telegram.</p>
      ${button('save','Сохранить расписание','accent','submit')}
      ${button('test','Прислать ссылку сейчас')}`);
    loginSettings(data.binding,data.allowLogin===true);
    footer.innerHTML=privacy+button('unlink','Отвязать Telegram','rm-text');
    const fields = form.elements;
    fields.enabled.checked = !!data.enabled;
    fields.time.value = data.time || '19:00';
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const zone = first ? local : data.timezone || local;
    const zones = new Set([zone,local,'Europe/Minsk','Europe/Moscow','Europe/Kyiv','Europe/Warsaw',
      'Asia/Almaty','Asia/Tbilisi','UTC',...(Intl.supportedValuesOf?.('timeZone') || [])]);
    for (const id of zones) fields.timezone.add(new Option(id.replaceAll('_',' '),id));
    if (first) {
      const hint = document.createElement('p');
      hint.textContent = 'Telegram подключён. Включите напоминания и сохраните расписание.';
      form.prepend(hint);
      form.addEventListener('input', () => hint.remove(), {once:true});
    }
  }
  const dismiss = () => {
    if (location.hash === '#reminders') history.replaceState(null,'',location.pathname + location.search);
  };
  async function request(action, fields={}) {
    if (active || !dialog.open) return;
    if (!session || token() !== session) return dialog.close();
    const controller = active = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    status.textContent = action === 'status' ? 'Загружаем настройки…' : 'Подождите…';
    error.textContent = '';
    const login = action === 'telegram-login';
    form.inert = loginForm.inert = footer.inert = true;
    try {
      const res = await fetch(login ? endpoint.replace(/\/student-reminders$/, '/course-sync') : endpoint, {
        method:'POST', headers:{'Content-Type':'application/json','X-Course-Session':session},
        credentials:'omit', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
        body:JSON.stringify(login ? {op:action,...fields} : {action,...fields}), signal:controller.signal
      });
      const data = await res.json();
      if (controller !== active || !dialog.open || token() !== session) return;
      if (!res.ok || (login && !data.ok)) throw Error(data.error);
      status.textContent = '';
      if (login) {
        loginSettings(fields.binding,fields.enabled);
        status.textContent = fields.enabled ? 'Вход через Telegram разрешён.' : 'Вход через Telegram отключён.';
      } else if (action === 'link') {
        if (!/^https:\/\/t\.me\/[A-Za-z0-9_]+\?start=[\w-]{1,64}$/.test(data.url)) throw Error('unavailable');
        confirmCode(data.url);
      } else if (action === 'test') status.textContent = 'Ссылка отправлена в Telegram.';
      else if (action === 'save') {
        status.textContent = data.enabled ? 'Расписание сохранено. Напоминания включены.' : 'Напоминания выключены.';
      } else if (data.linked) settings(data,action === 'confirm');
      else {
        unlinked();
        if (action === 'unlink') status.textContent = 'Чат отвязан. Бот больше не будет присылать напоминания.';
      }
    } catch (e) {
      if (controller !== active || !dialog.open) return;
      if (e.message === 'blocked') unlinked();
      else if (action === 'status') show(button('retry','Попробовать снова'));
      status.textContent = '';
      error.textContent = login && e.message === 'invalid' ? 'Проверьте привязку Telegram. Снова откройте настройки.' :
        action === 'test' && e.message === 'limit'
        ? 'Запрашивать ссылку можно раз в минуту. Попробуйте чуть позже.'
        : messages[e.message] || messages.unavailable;
    } finally {
      clearTimeout(timer);
      if (controller === active) {
        active = null;
        form.inert = loginForm.inert = footer.inert = false;
        if (focusLogin && loginForm.firstElementChild) {
          focusLogin = false;
          loginForm.scrollIntoView({block:'center'});
          loginForm.querySelector('input,button').focus({preventScroll:true});
        }
        if (dialog.open && (error.textContent || status.textContent))
          (error.textContent ? error : status).scrollIntoView({block:'nearest'});
      }
    }
  }
  function open(event) {
    if (dialog.open || $('syncDialog')?.open) return;
    focusLogin = event?.type === 'a101-login-settings';
    session = token();
    dialog.showModal();
    show('');
    if (session) request('status');
    else guest();
  }
  entry.onclick = open;
  entry.addEventListener('a101-login-settings',open);
  $('reminderClose').onclick = () => dialog.close();
  dialog.onclose = () => {
    active?.abort();
    active = session = null;
    form.inert = loginForm.inert = footer.inert = false;
    form.replaceChildren();
    loginForm.replaceChildren();
    footer.replaceChildren();
    if (!$('syncDialog')?.open) dismiss();
  };
  form.onclick = footer.onclick = event => {
    const el = event.target.closest('button[type=button]');
    if (!el || active) return;
    const action = el.dataset.remind;
    if (action === 'login' || action === 'signup') {
      history.replaceState(null,'','#reminders');
      dialog.close();
      (action === 'login' ? account : $('syncSignup')).click();
    } else if (action === 'code') confirmCode();
    else if (action === 'unlink') {
      show(`<p>Отвязать Telegram и удалить расписание? Вход через бота отключится. Уроки и прогресс останутся в аккаунте.</p>
        ${button('disconnect','Да, отвязать Telegram','accent')}${button('back','Отмена')}`);
    } else if (action === 'disconnect') request('unlink');
    else if (action === 'test' || action === 'link') request(action);
    else request('status');
  };
  form.onsubmit = event => {
    event.preventDefault();
    const values = new FormData(form);
    if (values.has('code')) return request('confirm',{code:values.get('code')});
    const days = values.getAll('days').map(Number);
    if (!days.length) {
      status.textContent = '';
      error.textContent = 'Выберите хотя бы один день недели.';
      form.querySelector('[name=days]').focus();
      return;
    }
    request('save',{enabled:values.has('enabled'), days, time:values.get('time'), timezone:values.get('timezone')});
  };
  form.oninput = loginForm.oninput = () => { status.textContent = error.textContent = ''; };
  window.addEventListener('storage', () => { if (dialog.open && token() !== session) dialog.close(); });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#reminders') open();
    else if (dialog.open) dialog.close();
  });
  if (location.hash === '#reminders') open();
})();
