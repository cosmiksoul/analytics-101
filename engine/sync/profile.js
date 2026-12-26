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
  let busy=false;
  const render=(title,body)=>{
    dlg.innerHTML=`<div class="profile-panel">
      <button type="button" class="profile-close" data-paction="close" aria-label="Закрыть">×</button>
      <h2 tabindex="-1" id="profileTitle">${title}</h2>${body}</div>`;
    if(dlg.open)dlg.querySelector('h2').focus({preventScroll:true});
  };
  const button=(label,action,style='accent')=>`<button type="button" class="btn ${style}" data-paction="${action}">${label}</button>`;
  const audience=`<p>По ссылке будут видны полученные награды. Новые появятся после синхронизации. Логин, почта, даты занятий и записи останутся скрытыми.</p>`;
  function show(settings){
    if(!settings.key){
      render('Открыть доступ по ссылке?',`<p class="profile-state">Коллекция закрыта</p>${audience}
        <label class="profile-opt"><input type="checkbox" id="profileParticipation">
        <span>Показывать также «Помощь проекту» и «Голос читателя»<small>Они говорят о том, что вы разрешали сбор статистики или отправляли анкету.</small></span></label>
        <p>Любой, у кого есть ссылка, сможет открыть и переслать её. Закрыть доступ можно здесь же.</p>
        <div class="profile-actions">${button('Создать ссылку','publish')}${button('Отмена','close','ghost')}</div>`);
      return;
    }
    const key=settings.key;
    if(typeof key!=='string'||!/^[a-f0-9-]{36}$/.test(key))throw Error('invalid');
    const address='https://cosmiksoul.github.io/analytics-101/profile.html#'+key;
    render('Публичная коллекция',`<p class="profile-state open">Доступна по ссылке</p>
      <p>${settings.participation?'Видны все полученные награды, включая значки за согласие на статистику и за отправку анкеты.':'Видны полученные награды, кроме значков за согласие на статистику и за отправку анкеты.'} Коллекция обновляется при синхронизации.</p>
      <a id="profilePreview" href="profile.html#${key}" target="_blank" rel="noopener noreferrer">Посмотреть страницу ↗</a>
      <div class="profile-actions">
        <button type="button" class="btn accent" data-share-profile="${address}">Поделиться</button>
        ${button('Скопировать ссылку','copy','ghost')}
      </div>
      <span class="profile-copy-result" role="status"></span>
      <p class="profile-stop">Если закрыть доступ, эта ссылка перестанет работать. При повторном включении вы получите новую.</p>
      ${button('Закрыть доступ','hide','ghost')}`);
  }
  async function load(action){
    if(busy)return;
    busy=true;
    const participation=dlg.querySelector('#profileParticipation')?.checked===true;
    render('Коллекция наград','<p role="status">Проверяем настройки доступа…</p>');
    try{
      const data=await manage(action+'-profile',participation);
      if(!dlg.open)return;
      if(action==='hide'&&!data.key){
        render('Доступ закрыт',`<p role="status">Прежняя ссылка больше не работает. Ваши награды остались в кабинете.</p>${button('Готово','close')}`);
      }else show(data);
    }catch{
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
    if(['publish','hide','get'].includes(action))load(action);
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
  dlg.onclose=()=>{if(!dlg.open)dlg.replaceChildren();};
  window.addEventListener('hashchange',update);
  window.addEventListener('a101-local-cleared',update);
  window.addEventListener('pagehide',()=>dlg.close());
  update();
}
