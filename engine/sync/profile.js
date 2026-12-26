// Owned by the signed-in cabinet. A progress import or a merge can never publish a profile.
function profileSharing({signedIn, manage, cardAPI}) {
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
  const shareSite='https://analytics-101-awards.butteryhoneysuckle7.chatgpt.site/c/';
  let busy=false, current=null, cardRequest=null, picture=null;
  function freeCard(){
    cardRequest?.abort();
    cardRequest=null;
    if(picture)URL.revokeObjectURL(picture);
    picture=null;
  }
  const render=(title,body)=>{
    freeCard();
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
        <p class="profile-fine">Награды обновляются при синхронизации. В превью попадут ник, аватар и число видимых наград. Логин и почта скрыты.</p>`
      :'';
    render(creating?'Открыть доступ по ссылке?':'Оформление коллекции',`
      <p>${creating?'Все, у кого есть ссылка, увидят награды. Ник и аватар по желанию.':
        'Новый ник и аватар появятся на странице и в новых превью. Ранее отправленные сообщения могут сохранить прежнюю карточку.'}</p>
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
  async function preview(key){
    const panel=dlg.querySelector('.profile-card');
    const share=dlg.querySelector('[data-share-profile]');
    const copy=dlg.querySelector('[data-paction="copy"]');
    const download=dlg.querySelector('.profile-download');
    const status=panel.querySelector('[role="status"]');
    const controller=new AbortController();
    cardRequest=controller;
    const timer=setTimeout(()=>controller.abort(),12000);
    const active=()=>dlg.open && cardRequest===controller && panel.isConnected;
    const read=async file=>{
      const response=await fetch(cardAPI+'/'+key+'/'+file,{signal:controller.signal,credentials:'omit',
        cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
      if(!response.ok)throw Error(response.status===404?'closed':'unavailable');
      return response;
    };
    try{
      const data=await (await read('summary.json')).json();
      if(!active())return;
      if(!/^[a-f0-9]{12}$/.test(data.version)||!Number.isInteger(data.count)||!Number.isInteger(data.total))throw Error('invalid');
      const suffix='?v='+data.version;
      const file=await (await read('card.png'+suffix)).blob();
      if(!active())return;
      if(file.type!=='image/png')throw Error('image');
      const img=new Image();
      img.alt=(data.nickname?data.nickname+' · ':'')+'Собрано наград — '+data.count+' из '+data.total;
      picture=URL.createObjectURL(file);
      img.src=picture;
      await img.decode();
      if(!active())return;
      panel.replaceChildren(img);
      download.href=picture;
      download.hidden=false;
      share.dataset.shareProfile=shareSite+key+suffix;
    }catch(error){
      if(!active())return;
      if(error.message==='closed'){
        render('Ссылка недоступна',button('Проверить доступ','get'));
        return;
      }
      status.textContent='Не удалось загрузить карточку. Можно отправить прямую ссылку на коллекцию.';
    }finally{
      clearTimeout(timer);
      if(active())share.disabled=copy.disabled=false;
    }
  }
  function show(settings){
    current=settings;
    if(!settings.key)return edit(settings);
    const key=settings.key;
    if(typeof key!=='string'||!/^[a-f0-9-]{36}$/.test(key))throw Error('invalid');
    const address='https://cosmiksoul.github.io/analytics-101/profile.html#'+key;
    render('Публичная коллекция',`
      <div class="profile-card-top"><span>Превью ссылки</span>${button('Изменить','edit','ghost small')}</div>
      <div class="profile-card"><span role="status">Готовим карточку…</span></div>
      <div class="profile-card-links">
        <a id="profilePreview" href="profile.html#${key}" target="_blank" rel="noopener noreferrer">Открыть коллекцию ↗</a>
        <a class="profile-download" hidden download="analytics-101.png">Скачать PNG</a>
      </div>
      <p class="profile-fine">${settings.participation?'В счётчик входят все награды, включая значки за статистику и анкету.':'Значки за статистику и анкету скрыты и не входят в счётчик.'}</p>
      <div class="profile-actions">
        <button type="button" class="btn accent" data-share-profile="${address}" disabled>Поделиться</button>
        <button type="button" class="btn ghost" data-paction="copy" disabled>Скопировать ссылку</button>
      </div>
      <span class="profile-copy-result" role="status"></span>
      <p class="profile-stop">После закрытия доступа ссылка перестанет работать. В отправленных сообщениях может остаться превью с ником, аватаром и числом наград.</p>
      ${button('Закрыть доступ','hide','ghost')}`);
    preview(key);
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
  dlg.onclose=()=>{if(!dlg.open){current=null;freeCard();dlg.replaceChildren();}};
  window.addEventListener('hashchange',update);
  window.addEventListener('a101-local-cleared',update);
  window.addEventListener('pagehide',()=>dlg.close());
  update();
}
