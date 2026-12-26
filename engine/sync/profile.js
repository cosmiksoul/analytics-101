// Owned by the signed-in cabinet. A progress import or a merge can never publish a profile.
function profileSharing({signedIn, manage}) {
  const head=document.querySelector('#meContent .me-head');
  if(!head)return;
  const entry=document.createElement('button');
  entry.type='button';
  entry.id='profileEntry';
  entry.className='btn ghost small';
  entry.setAttribute('aria-haspopup','dialog');
  entry.setAttribute('aria-label','Поделиться коллекцией');
  entry.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-5 5 5-5 5 5M5 11H3.5v9h17v-9H19"/></svg><span>Поделиться коллекцией</span>`;
  head.append(entry);
  const dlg=document.createElement('dialog');
  dlg.id='profileDialog';
  dlg.setAttribute('aria-labelledby','profileTitle');
  document.body.append(dlg);
  let busy=false, current=null;
  const render=(title,body)=>{
    dlg.innerHTML=`<div class="profile-panel">
      <button type="button" class="profile-close" data-paction="close" aria-label="Закрыть">×</button>
      <h2 tabindex="-1" id="profileTitle">${title}</h2>${body}</div>`;
    dlg.scrollTop=0;
    if(dlg.open)dlg.querySelector('h2').focus({preventScroll:true});
  };
  const button=(label,action,style='accent')=>`<button type="button" class="btn ${style}" data-paction="${action}">${label}</button>`;
  function edit(settings){
    const creating=!settings.key;
    const art=window.CourseAvatars;
    const choices=art?Object.entries(art.names).map(([id,label])=>`
      <label title="${label}"><input type="radio" name="avatar" value="${id}" aria-label="${label}" ${settings.avatar===id?'checked':''}>
        <span>${art.icon(id)}</span></label>`).join(''):'';
    const note=creating?`<label class="profile-opt"><input type="checkbox" id="profileParticipation">
        <span>Включить «Помощь проекту» и «Голос читателя»<small>По ним видно, что вы разрешали сбор статистики или отправляли анкету.</small></span></label>
        <p class="profile-fine">Награды обновляются при синхронизации. Логин и почта скрыты. Доступ можно закрыть.</p>`
      :'';
    render(creating?'Открыть доступ по ссылке?':'Оформление коллекции',`
      <p>${creating?'Все, у кого есть ссылка, увидят награды. Ник и аватар по желанию.':
        'Ник и аватар увидят все, у кого есть ссылка. Адрес коллекции останется прежним.'}</p>
      <form id="profileIdentity" autocomplete="off">
        <label for="profileNickname">Никнейм</label>
        <input id="profileNickname" type="text" autocomplete="off" spellcheck="false" placeholder="Например, Сова 101"
          maxlength="24" aria-describedby="profileNickHint profileNickError">
        <small id="profileNickHint">До 24 символов</small>
        <small id="profileNickError" role="alert"></small>
        ${art?`<fieldset class="profile-avatars"><legend>Аватар</legend>
          <div class="profile-picks">${choices}</div>
          <label class="profile-blank"><input type="radio" name="avatar" value="" ${settings.avatar?'':'checked'}>Без аватара</label>
        </fieldset>`:''}
        ${note}
        <div class="profile-actions">
          <button type="submit" class="btn accent" data-paction="${creating?'publish':'update'}">${creating?'Создать ссылку':'Сохранить'}</button>
          ${button('Отмена',creating?'close':'back','ghost')}
        </div>
      </form>`);
    const form=dlg.querySelector('#profileIdentity');
    const name=form.querySelector('#profileNickname');
    const error=form.querySelector('#profileNickError');
    name.value=settings.nickname||'';
    name.oninput=()=>{name.removeAttribute('aria-invalid');error.textContent='';};
    form.onsubmit=e=>{
      e.preventDefault();
      const nickname=name.value.normalize('NFC').trim().replace(/ +/g,' ');
      if(nickname && (!/^[\p{L}\p{N} _-]{1,24}$/u.test(nickname)||!/[\p{L}\p{N}]/u.test(nickname))){
        name.setAttribute('aria-invalid','true');
        error.textContent='Нужна хотя бы одна буква или цифра. Допустимы пробел, дефис и подчёркивание.';
        name.focus();return;
      }
      const fields={nickname:nickname||null,avatar:art?(form.elements.avatar.value||null):(settings.avatar||null)};
      if(creating)load('publish',{...fields,participation:form.querySelector('#profileParticipation').checked});
      else load('update',{...fields,key:settings.key});
    };
  }
  function show(settings){
    current=settings;
    if(!settings.key)return edit(settings);
    const key=settings.key;
    if(typeof key!=='string'||!/^[a-f0-9-]{36}$/.test(key))throw Error('invalid');
    const address='https://cosmiksoul.github.io/analytics-101/profile.html#'+key;
    const avatar=window.CourseAvatars?.icon(settings.avatar)||'';
    render('Публичная коллекция',`<p class="profile-state open">Доступна по ссылке</p>
      <div class="profile-signature">${avatar}<bdi></bdi>${button('Изменить','edit','ghost small')}</div>
      <p>${settings.participation?'Видны все полученные награды, включая значки за согласие на статистику и за отправку анкеты.':'Видны полученные награды, кроме значков за согласие на статистику и за отправку анкеты.'} Коллекция обновляется при синхронизации.</p>
      <a id="profilePreview" href="profile.html#${key}" target="_blank" rel="noopener noreferrer">Посмотреть страницу ↗</a>
      <div class="profile-actions">
        <button type="button" class="btn accent" data-share-profile="${address}">Поделиться</button>
        ${button('Скопировать ссылку','copy','ghost')}
      </div>
      <span class="profile-copy-result" role="status"></span>
      <p class="profile-stop">Если закрыть доступ, ссылка перестанет работать. Ник и аватар удалятся. При повторном включении вы получите новую ссылку.</p>
      ${button('Закрыть доступ','hide','ghost')}`);
    dlg.querySelector('.profile-signature bdi').textContent=settings.nickname||'Без никнейма';
  }
  async function load(action,fields={}){
    if(busy)return;
    busy=true;
    render('Коллекция наград',action==='update'?'<p role="status">Сохраняем изменения…</p>':'<p role="status">Проверяем настройки доступа…</p>');
    try{
      const data=await manage(action+'-profile',fields);
      if(!dlg.open)return;
      if(action==='hide'&&!data.key){
        render('Доступ закрыт',`<p role="status">Прежняя ссылка больше не работает. Ваши награды остались в кабинете.</p>${button('Готово','close')}`);
      }else show(data);
    }catch(err){
      if(dlg.open && err.message==='closed'){
        render('Ссылка изменилась',`<p role="alert">Доступ по прежней ссылке уже закрыт. Изменения не сохранены.</p>${button('Проверить доступ','get')}`);
        return;
      }
      if(dlg.open)render('Не удалось проверить доступ',`<p role="alert">Проверьте соединение и запросите состояние ссылки ещё раз.</p>${button('Проверить ещё раз','get')}`);
    }finally{busy=false;}
  }
  entry.onclick=()=>{
    if(!signedIn()){
      render('Поделиться коллекцией',`<p>Войдите в аккаунт, чтобы создать ссылку. Вы сами решаете, когда открыть доступ и когда его закрыть.</p>${button('Войти','login')}`);
      dlg.showModal();
      return;
    }
    dlg.showModal();
    if(!busy)load('get');
  };
  dlg.onclick=async e=>{
    const action=e.target.closest('[data-paction]')?.dataset.paction;
    if(e.target===dlg || action==='close')dlg.close();
    if(action==='login'){
      dlg.close();
      document.getElementById('syncEntry')?.click();
    }
    if(action==='edit')edit(current);
    if(action==='back')show(current);
    if(['hide','get'].includes(action))load(action);
    if(action==='copy'){
      const url=dlg.querySelector('[data-share-profile]').dataset.shareProfile;
      const status=dlg.querySelector('.profile-copy-result');
      try{await navigator.clipboard.writeText(url);status.textContent='Ссылка скопирована';}
      catch{
        const input=document.createElement('input');
        input.value=url;input.readOnly=true;
        input.setAttribute('aria-label','Ссылка на коллекцию');
        status.replaceChildren('Скопируйте ссылку вручную',input);
        input.focus();input.select();
      }
    }
  };
  const update=()=>{
    entry.hidden=location.hash.split('/')[0]!=='#badges';
    if(entry.hidden && dlg.open)dlg.close();
  };
  dlg.onclose=()=>{if(!dlg.open){current=null;dlg.replaceChildren();}};
  window.addEventListener('hashchange',update);
  window.addEventListener('a101-local-cleared',update);
  window.addEventListener('pagehide',()=>dlg.close());
  update();
}
