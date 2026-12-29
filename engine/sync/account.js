/* Account controls live only on «Моё обучение». */
function courseAccount(api) {
  const $=id=>document.getElementById(id);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const cloud='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18H6a5 5 0 0 1-.7-9.95 7.25 7.25 0 0 1 13.95 1.14A4.5 4.5 0 0 1 19 18h-2M9 15l3-3 3 3m-3-3v9"/></svg>';
  const top=document.querySelector('.me-heading'), foot=document.querySelector('.me-foot');
  top.insertAdjacentHTML('beforeend','<button class="btn ghost small" type="button" id="syncEntry">'+cloud+'<span>Войти</span></button>');
  top.insertAdjacentHTML('afterend','<div id="syncBar" hidden><span id="syncStatus" role="status"></span><button type="button" id="syncNow">Обновить</button></div>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="syncDialog" aria-labelledby="syncTitle">
    <div class="sync-head"><h2 id="syncTitle" tabindex="-1"></h2><button type="button" aria-label="Закрыть" id="syncClose">×</button></div>
    <form id="syncForm"></form><p id="syncError" role="alert"></p></dialog>`);
  const dialog=$('syncDialog'),form=$('syncForm'),entry=$('syncEntry'),bar=$('syncBar'),now=$('syncNow');
  const messages={
    login:'Логин должен содержать от 3 до 30 букв или цифр. Можно использовать дефис и подчёркивание.',
    password:'Нужно не меньше 10 символов. Пароль может занимать до 72 байт в UTF-8.',
    credentials:'Проверьте логин и пароль.', signup:'Этот логин недоступен. Выберите другой.',
    code:'Проверьте код. Возможно, он уже использован или срок его действия истёк.',limit:'Слишком много попыток. Попробуйте через 15 минут.',
    expired:'Срок входа истёк. Войдите заново.',storage:'Браузер не смог сохранить данные. Проверьте свободное место.',
    network:'Нет связи с сервером. Проверьте подключение и повторите попытку.',
    switched:'В другой вкладке сменился аккаунт. Обновите страницу.',
    linked:'Почта уже привязана. Чтобы сменить адрес, сначала отвяжите прежний.',
    mail:'Отправить письмо не удалось. Проверьте адрес или воспользуйтесь резервным кодом.',
    unavailable:'Сервис временно недоступен. Попробуйте ещё раз позже.',
    match:'Пароли не совпадают.',invalid:'Проверьте данные и повторите попытку.'
  };
  const button=(action,label,mode='ghost')=>`<button type="button" data-sync="${action}" class="btn ${mode}">${label}</button>`;
  const submit=(text,mode='accent')=>`<button type="submit" class="btn ${mode}">${text}</button>`;
  const field=(k,label,type='text',complete='off',more='')=>`<label>${label}<input required name="${k}" type="${type}" autocomplete="${complete}" ${more}></label>`;
  const login=field('login','Логин','text','username','minlength="3" maxlength="30" autocapitalize="off" spellcheck="false"');
  const password=field('password','Пароль','password','current-password');
  const next=field('next','Новый пароль','password','new-password','minlength="10"')+
             field('repeat','Повторите пароль','password','new-password','minlength="10"');
  const mail=field('email','Электронная почта','email','email');
  const otp=field('code','Код из письма','text','one-time-code','inputmode="numeric"');
  const privacy='<a href="privacy.html#cloud" target="_blank" rel="noopener">Конфиденциальность</a>';
  const awards='<p class="sync-note">Награды и серии занятий синхронизируются. «Помощь проекту» показывает, что вы когда-то разрешили сбор статистики. Разрешение между браузерами не переносится. После отключения сбора значок остаётся. «Голос читателя» означает, что вы отправили анкету. Ответы с аккаунтом не связаны.</p>';
  const warn='<p class="sync-note">Supabase хранит отметки уроков и заданий, закладки, место чтения в выбранном маршруте и последний открытый урок. Заметки, ответы на вопросы уроков и история чтения остаются здесь. При входе сервис обрабатывает IP-адрес. '+privacy+'</p>';
  function summary(title,data) {
    const n=p=>Object.keys(data).filter(k=>k.startsWith(p+'/')).length;
    const best=Number.isSafeInteger(data['streak-best'])?data['streak-best']:0;
    return `<div class="sync-count"><strong>${title}</strong><span>Уроки · ${n('done')} 　Закладки · ${n('mark')} 　Практика · ${n('task')+n('case')+n('sql')}</span>
      <span>Награды · ${n('badge')} 　Рекорд · ${best} дн.</span></div>`;
  }
  let mode, busy=false, emailEnabled=false, address='', statusLabel='';
  let telegram=null;
  function stopTelegram() {
    const attempt=telegram;
    telegram=null;
    clearTimeout(attempt?.timer);
    if(attempt?.proof)api.telegram('login-cancel',attempt.proof).catch(()=>{});
  }
  function screen(key,title,html) {
    if(key!=='telegram' && telegram)stopTelegram();
    mode=key;
    $('syncTitle').textContent=title;
    $('syncError').textContent='';
    form.innerHTML=html;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    (form.querySelector('input, a#syncTelegram')||form.querySelector('button'))?.focus({preventScroll:true});
  }
  function view(key) {
    const user=api.current();
    if(key==='signin') screen(key,'Вход в кабинет',`<p>Войдите под тем же логином, чтобы продолжить на другом устройстве.</p>
      ${login}${password}${submit('Войти')}${button('telegram','Войти через Telegram')}
      ${button('signup','Создать аккаунт')}${button('forgot','Забыли пароль?','plain')}${awards}
      <p class="sync-note">Без входа прогресс остаётся на устройстве. На общем компьютере после занятия удалите локальные данные курса. ${privacy}</p>`);
    if(key==='signup')screen(key,'Создать аккаунт',`<p>Придумайте псевдоним. Имя и почта не нужны.</p>
      ${login}<small>От 3 до 30 символов. Можно использовать русские и латинские буквы, цифры, дефис и подчёркивание.</small>
      ${field('password','Пароль','password','new-password','minlength="10"')}<small>Не меньше 10 символов.</small>
      ${field('repeat','Повторите пароль','password','new-password')}${awards}${warn}
      <p class="sync-note">Если вы разрешили <a href="privacy.html#statistics" target="_blank" rel="noopener">статистику</a>, учебник учтёт регистрацию в общем числе за день без логина и пароля.</p>
      <p>После входа сохраните резервный код в настройках. Он понадобится, если вы забудете пароль.</p>
      ${submit('Создать аккаунт')}${button('signin','У меня есть аккаунт','plain')}`);
    if(key==='settings' && user)screen(key,'Аккаунт · '+user.login,`<p>${esc(statusLabel)}</p>${awards}${warn}
      ${button(user.paused?'resume':'pause', user.paused?'Возобновить синхронизацию':'Приостановить синхронизацию')}
      ${$('reminderEntry')?button('chat','Настроить вход через Telegram'):''}
      <h3>Восстановление доступа</h3><p>Сохраните одноразовый код в надёжном месте. ${user.linked?'Почта привязана. Если забудете пароль, восстановить доступ можно по письму или резервному коду.':'Без резервного кода'+(user.mail?' или привязанной почты':'')+' восстановить доступ не получится.'}</p>
      ${button('rescue','Получить резервный код')}
      ${user.linked?button('unlink','Отвязать почту'):user.mail?button('link','Привязать почту для восстановления'):''}
      <h3>Это устройство</h3><p>После выхода откроется локальный профиль. Ваши заметки и ответы снова появятся при входе на этом устройстве.</p>
      ${button('leave','Выйти из аккаунта')}${button('delete','Удалить аккаунт','plain danger')}`);
    if(key==='leave')screen(key,'Выйти из аккаунта?',`<p>${api.changed()?'Есть изменения, которые ещё не попали в облако. Они сохранятся здесь до следующего входа.':'Прогресс в облаке сохранится.'} Вернём локальный профиль, который был здесь до входа.</p>${submit('Выйти')}${button('settings','Отмена')}`);
    if(key==='delete')screen(key,'Удалить аккаунт?',`<p>Из облака исчезнут аккаунт и весь его прогресс. На этом устройстве удалятся и его локальные записи. В файл прогресса не входят коллекция наград и серии занятий.</p><a href="index.html#progress">Сначала скачать копию</a>
      ${password}<label class="sync-check"><input type="checkbox" required>Понимаю, что отменить удаление нельзя</label>
      ${submit('Удалить аккаунт','danger ghost')}${button('settings','Отмена')}`);
    if(key==='rescue')screen(key,'Резервный код',`<p>Новый код заменит предыдущий. Сохраните его отдельно от пароля.</p>${password}${submit('Создать код')}${button('settings','Назад')}`);
    if(key==='link')screen(key,'Почта для восстановления',`<p>На этот адрес придёт код подтверждения. Почта понадобится только для восстановления доступа. Письмо отправим через Gmail. ${privacy}</p>${mail}${password}${submit('Отправить код')}${button('settings','Отмена')}`);
    if(key==='unlink')screen(key,'Отвязать почту?',`<p>После отвязки восстановить доступ можно будет только по резервному коду. Убедитесь, что сохранили его.</p>${password}${submit('Отвязать почту')}${button('settings','Отмена')}`);
    if(key==='forgot')screen(key,'Восстановить доступ',`<p>Введите логин и резервный код из настроек. Код работает один раз.</p>${login}
      ${field('code','Резервный код','text','off','spellcheck="false"')}${next}${submit('Изменить пароль')}
      ${emailEnabled?button('recover','Получить код по почте'):''}${button('signin','Вернуться ко входу','plain')}`);
    if(key==='recover')screen(key,'Сброс по почте',`<p>Укажите привязанный адрес. Письмо придёт через Gmail. ${privacy}</p>${mail}${submit('Отправить код')}${button('signin','Отмена')}`);
    if(key==='conflict'){
      const c=api.conflict();
      const names=window.A101.paths;
      const title=d=>{
        const key=c.local.path===c.remote.path
          ? Object.keys(names).find(k=>c.local['start/'+k]!==c.remote['start/'+k])||d.path : d.path;
        return names[key]?esc(names[key].title)+' · этап '+((d['start/'+key]||0)+1):
          d.route==='core'?'Основной маршрут':'Весь курс';
      };
      if(c)screen(key,'Какой маршрут оставить?',`<p>На устройствах выбраны разные маршруты или начальные этапы. Прочитанные уроки сохранятся при любом выборе.</p>
        ${button('local','Здесь · '+title(c.local))}${button('remote','В облаке · '+title(c.remote))}`);
    }
  }
  const done=msg=>screen('done','Готово','<p>'+msg+'</p>'+button('signin','Войти','accent'));
  function preview(session,first=false,fromTelegram=false) {
    const r=api.prepare(session);
    const notice=fromTelegram?'<p class="sync-note">Проверьте логин. Если это чужой аккаунт, нажмите «Отмена».</p>':'';
    const local=Object.keys(r.local).length>0;
    const text=r.known?'Сверим сохранённые здесь данные этого аккаунта с облаком.':local?
      'Выберите, переносить ли в аккаунт прогресс из этого браузера. Гостевой профиль сохранится.':'После входа загрузим ваш прогресс из облака.';
    screen('preview','Синхронизация · '+r.account,`${notice}<p>${text}</p>${summary('В браузере',r.local)}${summary('В облаке',r.cloud)}
      ${local?'<p>При объединении сохранятся все награды. Один день занятий на двух устройствах засчитается один раз.</p>':''}${warn}
      ${first?'<p>Аккаунт создан. После входа сохраните резервный код в настройках.</p>':''}
      ${submit(local?'Объединить и войти':'Включить синхронизацию')}
      ${!r.known && local?button('cloud','Войти без переноса'):''}${button('close','Отмена','plain')}`);
    // A reply can arrive while the user is pressing Enter on the bot link.
    if(fromTelegram)$('syncTitle').focus({preventScroll:true});
  }
  function telegramError(message) {
    screen('retry','Вход через Telegram',`<p role="alert">${esc(message)}</p>
      ${button('telegram','Запросить новую ссылку','accent')}${button('signin','Войти по паролю')}`);
  }
  async function pollTelegram(attempt) {
    if(telegram!==attempt || !dialog.open)return;
    if(Date.now()>=attempt.deadline)return telegramError(messages.expired);
    try{
      const r=await api.telegram('login-poll',attempt.proof);
      if(telegram!==attempt || !dialog.open) {
        // A cancelled poll may have consumed a one-time approval before cancellation arrived.
        if(r.token)api.request('logout',{},r.token).catch(()=>{});
        return;
      }
      if(r.status==='pending') {
        attempt.timer=setTimeout(()=>pollTelegram(attempt),3000);
        return;
      }
      attempt.proof=null;
      if(r.status==='denied')return telegramError('Вход не подтверждён. Проверьте, разрешён ли вход через Telegram в разделе «Напоминания» вашего кабинета.');
      if(r.status==='expired')return telegramError(messages.expired);
      if(r.status!=='approved'||!r.token||!r.id||!r.login||!r.data)throw Error('unavailable');
      preview(r,false,true);
    }catch(e){
      if(telegram===attempt && dialog.open) {
        api.cancel();
        telegramError(messages[e.message]||messages.unavailable);
      }
    }
  }
  async function startTelegram() {
    const attempt=telegram={deadline:Date.now()+300000};
    const back=button('signin','Отменить и вернуться');
    screen('telegram','Вход через Telegram','<p role="status">Готовим одноразовую ссылку…</p>'+back);
    try{
      const {requestId,secret,url,matchCode}=await api.telegram('login-start');
      if(!/^[a-f0-9-]{36}$/.test(requestId)||!/^[a-f0-9]{64}$/.test(secret))throw Error('unavailable');
      if(telegram!==attempt || !dialog.open) {
        api.telegram('login-cancel',{requestId,secret}).catch(()=>{});
        return;
      }
      attempt.proof={requestId,secret};
      if(!/^https:\/\/t\.me\/[A-Za-z0-9_]+\?start=login_[a-f0-9-]{36}$/.test(url) ||
          !url.endsWith(requestId) || !/^\d{6}$/.test(matchCode))throw Error('unavailable');
      screen('telegram','Вход через Telegram',`<p>Откройте бота, нажмите «Запустить» и сверьте код. Подтвердите вход только при совпадении.</p>
        <strong id="syncMatch">${matchCode}</strong>
        <a class="btn accent" id="syncTelegram" target="_blank" rel="noopener noreferrer" href="${url}">Открыть Telegram</a>
        <p role="status">Ждём подтверждения. Через 5 минут ссылка перестанет работать. Не пересылайте её.</p>
        <p class="sync-note">Вход нужно заранее разрешить в разделе «Напоминания» своего кабинета. <a href="privacy.html#telegram" target="_blank" rel="noopener">Как хранятся данные</a></p>
        ${back}`);
      attempt.timer=setTimeout(()=>pollTelegram(attempt),3000);
    }catch(e){
      if(telegram===attempt && dialog.open)telegramError(messages[e.message]||messages.unavailable);
    }
  }
  async function submitForm() {
    const b=Object.fromEntries(new FormData(form));
    if(b.repeat!==undefined && b.repeat!==(b.next??b.password))throw Error('match');
    delete b.repeat;
    if(['signin','signup'].includes(mode)) {
      const first=mode==='signup';
      const r=await api.request(mode,b);
      if(first)window.dispatchEvent(new Event('a101-signup'));
      return preview(r,first);
    }
    if(mode==='preview')return api.connect('merge');
    if(mode==='delete'||mode==='leave')return api.leave(mode==='delete',b.password);
    if(mode==='rescue') {
      const r=await api.setting('rescue',b);
      return screen('code','Сохраните код',`<p>Показываем его один раз. Он понадобится вместе с логином, если вы забудете пароль.</p>
        <code id="syncCode">${esc(r.code)}</code>${button('copy','Скопировать код')}${button('close','Я сохранил код','accent')}`);
    }
    if(mode==='forgot'||mode==='reset') {
      await api.request(mode==='forgot'?'restore':'reset',mode==='forgot'?b:{...b,email:address});
      return done('Пароль изменён. Войдите с новым паролем. На остальных устройствах потребуется повторный вход.');
    }
    if(mode==='recover'||mode==='link'){
      address=b.email;
      if(mode==='recover')await api.request(mode,b);else await api.setting(mode,b);
      const restore=mode==='recover';
      return screen(restore?'reset':'confirm','Проверьте почту',`<p>${restore?'Если адрес привязан к аккаунту, на него придёт код. Проверьте также папку «Спам».':'Введите код из письма. Если оно не пришло, проверьте папку «Спам».'}</p>${otp}${restore?next:''}${submit(restore?'Изменить пароль':'Подтвердить')}`);
    }
    if(mode==='confirm'||mode==='unlink'){
      await api.setting(mode,{...b,email:address});view('settings');
    }
  }
  async function act(action) {
    if(action==='telegram'){startTelegram();return;}
    if(action==='chat'){
      dialog.close();
      $('reminderEntry').dispatchEvent(new Event('a101-login-settings'));
      return;
    }
    if(action==='close')return dialog.close();
    if(action==='cloud')return api.connect('cloud');
    if(action==='forgot') {
      try {emailEnabled=(await api.request('features')).mail;}catch{emailEnabled=false;}
    }
    if(action==='copy'){
      await navigator.clipboard.writeText($('syncCode').textContent);
      form.querySelector('[data-sync="copy"]').textContent='Код скопирован';return;
    }
    if(['pause','resume'].includes(action)){ await api.pause(action==='pause');dialog.close();return; }
    if(['local','remote'].includes(action)){await api.sync(true,action);dialog.close();return;}
    view(action);
  }
  async function guard(fn) {
    if(busy)return;
    busy=true;form.setAttribute('aria-busy','true');$('syncError').textContent='';
    try{await fn();}catch(e){$('syncError').textContent=messages[e.message]||messages.unavailable;}
    finally{busy=false;form.removeAttribute('aria-busy');}
  }
  form.onsubmit=e=>{e.preventDefault();guard(submitForm);};
  form.onclick=e=>{const b=e.target.closest('[data-sync]');if(b)guard(()=>act(b.dataset.sync));};
  $('syncClose').onclick=()=>{if(!busy)dialog.close();};
  dialog.oncancel=e=>{if(busy)e.preventDefault();};
  dialog.onclose=()=>{stopTelegram();api.cancel();form.replaceChildren();address='';};
  window.addEventListener('pagehide',()=>{
    if(telegram||mode==='preview'){stopTelegram();api.cancel();dialog.close();}
  });
  if($('loginNote'))$('loginNote').hidden=!!api.current();
  const signup=$('syncSignup');
  if(signup)signup.onclick=()=>view(api.current()?'settings':'signup');
  const requested=new URL(location.href);
  const entryMode=requested.searchParams.get('auth');
  if(['signup','signin'].includes(entryMode)){
    requested.searchParams.delete('auth');
    history.replaceState(history.state,'',requested);
    view(api.current()?'settings':entryMode);
  }
  entry.onclick=()=>view(api.current()?'settings':'signin');
  now.onclick=()=>{if(api.conflict())view('conflict');else if(api.current()?.paused)view('settings');else api.sync(true);};
  return {status(user,status,n){
    entry.querySelector('span').textContent=user?user.login:'Войти';
    entry.title=user?'Настройки аккаунта':'Синхронизировать прогресс между устройствами';
    bar.hidden=!user;
    if($('loginNote'))$('loginNote').hidden=!!user;
    if(!user)return;
    const time=new Date(user.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
    const labels={paused:'Синхронизация приостановлена',busy:'Сверяем прогресс…',ready:'Синхронизировано в '+time,
      offline:'Нет связи. Изменения сохранены в браузере.',failed:'Сервер недоступен. Повторим позже.',
      conflict:'На устройствах разные маршруты.',pending:'Есть несохранённые в облаке отметки.',
      storage:'Браузер не смог записать прогресс. Проверьте доступ к хранилищу.'};
    statusLabel=(labels[status]||labels.ready)+(n?' В очереди — '+n:'');
    $('syncStatus').textContent=statusLabel;
    now.textContent=status==='conflict'?'Выбрать маршрут':user.paused?'Настройки':'Обновить';
    now.disabled=status==='busy';
    foot.innerHTML='Заметки, ответы и история чтения хранятся только в этом браузере. <a href="index.html#progress">Сохранить копию прогресса</a>';
  }};
}
