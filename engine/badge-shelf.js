/* The cabinet reads the same collection that unlocks badges inside lessons. */
(() => {
  'use strict';
  const api=window.CourseBadges;
  if(!api)return;
  const {esc,groups,names,medal}=api;
  const $=id=>document.getElementById(id);
  const completed=b=>b.earned?'Получено':b.now+' из '+b.goal;
  const cap=b=>b.group==='chapter'?b.mod.toUpperCase()+' · Глава '+b.number:
    b.group==='module'?'Медаль модуля':groups[b.group];
  const plural=n=>n%100>=11&&n%100<=14?'дней':n%10===1?'день':[2,3,4].includes(n%10)?'дня':'дней';
  const flame=`<svg class="badge-fire" viewBox="0 0 32 40" aria-hidden="true">
    <path d="M17 1C19 12 3 12 8 22Q4 20 4 15C-4 32 8 39 16 39C31 39 37 21 24 11Q26 17 22 19Q25 9 17 1" fill="#ed673c"/>
    <path d="M17 17C17 24 7 26 11 34Q16 42 22 33Q26 27 17 17" fill="#ffd158"/></svg>`;
  const current=s=>s.current+' '+plural(s.current)+' подряд';
  const stateIcon=earned=>earned?'<span class="pin-status got">✓ Получено</span>':'';
  const line=(now,goal)=>`<span class="pin-meter" aria-hidden="true"><i style="width:${100*now/goal}%"></i></span>`;
  const tone=b=>'pin-'+b.tone;
  function preview(s) {
    const row=s.won.slice(-3).reverse();
    for(const b of s.items.filter(b=>['first','task-1','pin'].includes(b.id)))if(row.length<3 && !b.earned)row.push(b);
    return `<a href="#badges" id="badgePreview">
      <span class="pin-stack">${row.map(b=>medal(b)).join('')}</span>
      <span><b>Мои награды</b><small>${s.won.length} из ${s.items.length} в коллекции</small></span>
      <span class="pin-streak">${flame}${s.current?current(s):s.best?'Рекорд · '+s.best+' '+plural(s.best):'Начать серию'}</span>
      <span class="pin-arrow" aria-hidden="true">→</span></a>`;
  }

  let category='all', earnedOnly=false, currentSet;
  const opened=new Set();
  function tile(b){
    const body=b.earned?stateIcon(true):b.goal===1?'<span class="pin-status">Как получить</span>':
      `<span class="pin-status">${line(b.now,b.goal)}${b.now} / ${b.goal}</span>`;
    return `<button type="button" class="pin-tile ${tone(b)}${b.earned?' earned':''}" data-pin="${b.id}" aria-haspopup="dialog"
      aria-label="${esc(cap(b))}, ${esc(b.title)}, ${completed(b)}">
      ${medal(b)}<span class="pin-label">${esc(b.title)}</span>${body}</button>`;
  }
  function section(title,list,k,fold=false) {
    const visible=list.filter(b=>!earnedOnly||b.earned);
    if(!visible.length)return '';
    const n=list.filter(b=>b.earned).length;
    const label=`<span>${esc(title)}</span><small>${n} / ${list.length}</small>`;
    const grid=`<div class="pin-grid">${visible.map(tile).join('')}</div>`;
    if(fold)return `<details class="pin-group pin-chapter" data-volume-key="${k}" ${opened.has(k)||category==='chapter'||earnedOnly?'open':''}>
      <summary>${label}</summary>${grid}</details>`;
    return `<section class="pin-group pin-${k}"><h3>${label}</h3>${grid}</section>`;
  }
  function draw(){
    const items=currentSet.items;
    const content=Object.entries(groups).filter(([k])=>category==='all'||category===k).map(([k,title])=>{
      const list=items.filter(b=>b.group===k);
      return k==='chapter'?Object.entries(names).map(([mod,name])=>
        section('Главы · '+name,list.filter(b=>b.mod===mod),mod,true)).join(''):
        section(k==='module'?'Медали модулей':title,list,k);
    }).join('');
    $('pinGroups').innerHTML=content||`<div class="pin-empty">В этой подборке пока нет наград. <button type="button" data-show-all>Посмотреть условия</button></div>`;
    $('pinGroups').querySelectorAll('details').forEach(el=>el.ontoggle=()=>{
      if(category==='all'&&!earnedOnly) el.open?opened.add(el.dataset.volumeKey):opened.delete(el.dataset.volumeKey);
    });
  }
  const dlg=document.createElement('dialog');
  dlg.id='pinDialog';
  dlg.setAttribute('aria-labelledby','pinTitle');
  document.body.append(dlg);
  dlg.addEventListener('click',e=>{
    if(e.target===dlg || e.target.closest('[data-pin-close]'))dlg.close();
  });
  function details(b, batch=[], index=0) {
    const lesson=b.missing && window.A101.lessons[b.missing];
    const another=index+1<batch.length;
    const title=batch.length>1?'Награда '+(index+1)+' из '+batch.length+' · '+cap(b):cap(b);
    const hint=b.earned?'В вашей коллекции':b.group==='streak'?'Личный рекорд · '+b.now+' из '+b.goal:
      b.lesson?'Пройдено уроков · '+b.now+' из '+b.goal:b.goal>1?'Выполнено · '+b.now+' из '+b.goal:'Ещё не получено';
    const action=lesson?'Открыть урок '+lesson.num:b.id==='signup'?'Создать аккаунт':b.id==='consent'?'Настройки статистики':
      b.id==='survey'?'К опросу':b.id==='map'?'К карте':b.group==='practice'&&b.id!=='first'?'К заданию':'Перейти к уроку';
    dlg.innerHTML=`<div class="pin-detail ${tone(b)}">
      <button type="button" data-pin-close aria-label="Закрыть" autofocus>×</button>
      <div class="pin-display">${medal(b,true)}</div>
      <div class="pin-info"><small>${esc(title)}</small><h2 id="pinTitle">${esc(b.title)}</h2>
      <p>${esc(b.detail)}</p><b>${hint}</b>${!b.earned&&b.goal>1?line(b.now,b.goal):''}
      ${b.earned?`<button type="button" class="btn ${another?'ghost':'accent'} pin-share" data-share-earned
        data-share-badge="${esc(b.id)}" data-share-title="${esc(b.title)}">Поделиться наградой</button>`:''}
      ${another?'<button type="button" class="btn accent" data-pin-next>Следующая награда →</button>':
        b.earned?'<button type="button" class="btn ghost" data-pin-close>К коллекции</button>':
        `${lesson?'<p class="pin-lesson">'+esc(lesson.title)+'</p>':''}<a class="btn accent" href="${esc(b.link)}">${action} →</a>`}
      </div></div>`;
    if(another)dlg.querySelector('[data-pin-next]').onclick=()=>details(batch[index+1],batch,index+1);
    if(!dlg.open)dlg.showModal();
    else {
      dlg.scrollTop=0;
      dlg.querySelector('[data-pin-close]').focus({preventScroll:true});
    }
  }
  function show(s) {
    currentSet=s;
    const today=s.today?'Сегодняшнее занятие засчитано':s.current?'Продолжите серию сегодня':'Начните с урока или задания';
    const next=api.streakLevels.find(n=>n>s.current);
    const streakLabel=s.current?current(s):'Серия занятий';
    $('meRows').innerHTML=`<div id="badges">
      <div class="pin-overview">
        <div class="pin-total"><strong>${s.won.length} <small>из ${s.items.length}</small></strong>
          <span>В коллекции</span>${line(s.won.length,s.items.length)}</div>
        <div class="pin-chain">${flame}<div><strong>${streakLabel}</strong><span>${today}</span></div></div>
        <div class="pin-best"><b>Рекорд · ${s.best} ${plural(s.best)}</b>
          <span>${next?'Следующая цель · '+next+' '+plural(next):'Все цели серии достигнуты'}</span></div>
      </div>
      <details class="pin-help"><summary>Как получить и сохранить награды</summary>
        <p>Отмечайте уроки пройденными. Для медали модуля нужны и уроки на выбор. Для маршрута достаточно уроков из его списка. Одно занятие может принести несколько наград.</p>
        <p>Для серии раз в день ответьте на вопрос, пройдите урок, выполните задание или решите шаг кейса. Дни считаются по местному времени. После пропуска серия начинается заново, рекорд и полученные награды остаются.</p>
        <p>Без входа награды и серии хранятся только в этом браузере. Чтобы продолжить на другом устройстве, войдите в тот же аккаунт. При объединении прогресса сохранятся все награды. Если заниматься на двух устройствах в один день, он засчитается один раз.</p>
        <p>Значок за согласие на сбор статистики останется у вас и после её отключения. В другом браузере сбор нужно разрешить отдельно. <a href="privacy.html#cloud">Что хранится в аккаунте</a></p>
      </details>
      <div class="pin-filters"><label><span>Раздел</span> <select id="pinCategory" aria-label="Раздел коллекции">${[['all','Все награды'],...Object.entries(groups)].map(([k,title])=>
        `<option value="${k}" ${k===category?'selected':''}>${title}</option>`).join('')}</select></label>
        <label><input id="pinEarned" type="checkbox" ${earnedOnly?'checked':''}> Только полученные</label></div>
      <div id="pinGroups"></div></div>`;
    $('pinCategory').onchange=e=>{category=e.target.value;draw();};
    $('pinEarned').onchange=e=>{earnedOnly=e.target.checked;draw();};
    $('pinGroups').onclick=e=>{
      if(e.target.closest('[data-show-all]')){
        earnedOnly=$('pinEarned').checked=false;
        $('pinEarned').focus();draw();return;
      }
      const id=e.target.closest('button[data-pin]')?.dataset.pin;
      const item=s.items.find(b=>b.id===id);
      if(item)details(item);
    };
    draw();
    if (location.hash.startsWith('#badges/') && !dlg.open) {
      const ids=new Set(location.hash.slice('#badges/'.length).split(','));
      const batch=s.items.filter(b=>ids.has(b.id) && (ids.size===1 || b.earned));
      history.replaceState(null,'','#badges');
      if(batch.length)details(batch[0],batch);
    }
  }
  window.A101.badgeShelf={preview,show};
})();
