// A public view never reads the visitor's account or mixes in their own collection.
(() => {
  'use strict';
  const main=document.getElementById('publicCollection');
  if(!main)return;
  const api=window.CourseBadges;
  const own='<a class="profile-own" href="personal.html#badges">Моя коллекция наград →</a>';
  const keyPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  let request=null;

  function message(state,title,detail='',owner=''){
    main.dataset.state=state;
    main.innerHTML=`<section class="profile-message" role="status">
      ${owner}<h1>${title}</h1>${detail?'<p>'+detail+'</p>':''}
      ${state==='error'?'<button type="button" class="btn accent" data-profile-retry>Повторить</button>':''}
      ${state==='loading'?'':own}</section>`;
  }
  const closed=()=>message('closed','Коллекция недоступна',
    'Возможно, владелец закрыл доступ или сменил ссылку. Попросите у него новую ссылку.');

  // The border has one tick per badge in the full catalog. The inner rosette
  // repeats the engraving used on the course's individual award covers.
  function illustration(badges,total){
    const ticks=Array.from({length:total},(_,i)=>
      `<path transform="rotate(${i*360/total})" d="M0 -137v8" stroke="${i<badges.length?'var(--brand)':'var(--border)'}"/>`).join('');
    const rings=Array.from({length:15},(_,i)=>
      `<ellipse rx="118" ry="78" transform="rotate(${i*12})"/>`).join('');
    const highlights=badges.slice(0,3);
    return `<div aria-hidden="true" class="profile-fan" data-count="${highlights.length}">
      <svg viewBox="-145 -145 290 290" class="profile-rosette">
        <circle r="118" fill="var(--ice)"/>
        <g fill="none" stroke="var(--brand)" stroke-width=".65" opacity=".14">${rings}</g>
        <g stroke-width="2.5" stroke-linecap="round">${ticks}</g>
      </svg>${highlights.map(b=>api.medal(b,true)).join('')}
    </div>`;
  }

  // Only an explicitly public nickname and a bundled illustration can identify this collection.
  function identity(nickname,avatar){
    const art=window.CourseAvatars;
    const name=typeof nickname==='string'?nickname.trim():'';
    const picture=typeof avatar==='string' && art && Object.hasOwn(art.names,avatar);
    if(!name && !picture)return '';
    return `<div class="profile-owner">
      ${picture?`<span class="profile-avatar" role="img" aria-label="${api.esc(art.names[avatar])}">${art.icon(avatar)}</span>`:''}
      ${name?`<bdi class="profile-nickname">${api.esc(name)}</bdi>`:''}
    </div>`;
  }

  function render({badges:ids,nickname,avatar}){
    const owner=identity(nickname,avatar);
    // Only the trusted build-time catalog supplies badge labels, SVG markup and URLs.
    const all=api.publicItems();
    const awarded=new Set(ids);
    const badges=all.filter(b=>awarded.has(b.id));
    if(!badges.length){
      message('empty','Пока нет наград','Здесь появятся первые награды, когда владелец коллекции их получит.',owner);
      return;
    }
    const {esc,names,groups,medal}=api;
    const shelves=[];
    function section(key,title,items){
      if(!items.length)return;
      const links=items.map(b=>`<li><a href="badge-${esc(b.id)}.html" data-public-badge="${esc(b.id)}">
        ${medal(b,true)}<span>${esc(b.title)}</span></a></li>`).join('');
      shelves.push(`<section class="profile-group" data-group="${key}" style="--places:${Math.min(items.length,6)}">
        <h2>${esc(title)} <small>${items.length}</small></h2>
        <ul>${links}</ul></section>`);
    }
    for(const [key,name] of Object.entries(groups)){
      const items=badges.filter(b=>b.group===key);
      if(key==='chapter'){
        for(const [mod,label] of Object.entries(names)){
          section(key,'Главы · '+label,items.filter(b=>b.mod===mod));
        }
      }else section(key,key==='module'?'Медали модулей':name,items);
    }
    const sections=Object.entries(groups).filter(([k])=>badges.some(b=>b.group===k));
    const filter=sections.length<2?'':`<select aria-label="Раздел коллекции" id="profileFilter">
      <option value="">Все разделы</option>
      ${sections.map(([key,title])=>`<option value="${key}">${esc(title)}</option>`).join('')}
    </select>`;
    main.dataset.state='ready';
    main.innerHTML=`<header class="profile-intro">
      <div>${owner}<h1>Коллекция наград</h1>
      <p id="profileCount">Собрано <strong>${badges.length}</strong> из ${all.length}</p></div>
      ${illustration(badges,all.length)}
    </header>
    <div class="profile-tools">${filter}${own}</div>
    <div class="profile-shelves">${shelves.join('')}</div>`;
    const input=main.querySelector('#profileFilter');
    input?.addEventListener('change',()=>{
      for(const row of main.querySelectorAll('.profile-group')){
        row.hidden=!!input.value && input.value!==row.dataset.group;
      }
    });
  }

  function clear(){
    request?.abort();
    request=null;
    main.dataset.state='loading';
    main.replaceChildren();
  }
  async function load(){
    clear();
    if(document.hidden)return;
    const key=location.hash.slice(1);
    if(!keyPattern.test(key)){closed();return;}
    const controller=new AbortController();
    request=controller;
    const active=()=>request===controller && key===location.hash.slice(1) && !document.hidden;
    message('loading','Загружаем коллекцию…');
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      if(!main.dataset.endpoint)throw Error('offline');
      const response=await fetch(main.dataset.endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({op:'view-profile',key}),signal:controller.signal,
        credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'
      });
      if(!active())return;
      if(response.status===404){closed();return;}
      if(!response.ok)throw Error('profile');
      const data=await response.json();
      if(!Array.isArray(data.badges))throw Error('profile');
      if(active())render(data);
    }catch{
      if(active())message('error','Не удалось открыть коллекцию','Проверьте соединение и попробуйте ещё раз.');
    }finally{
      clearTimeout(timer);
      if(request===controller)request=null;
    }
  }
  main.addEventListener('click',e=>{if(e.target.closest('[data-profile-retry]'))load();});
  window.addEventListener('hashchange',load);
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',e=>{if(e.persisted && !request)load();});
  document.addEventListener('visibilitychange',()=>document.hidden?clear():load());
  load();
})();
