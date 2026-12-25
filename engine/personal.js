/* Локальный кабинет. Последний открытый урок и отметка «пройдено» независимы. */
(() => {
  'use strict';
  const { lessons, modules, paths, storageKey, route, journal } = window.A101;
  const {read,list,update} = journal, $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
  const all = Object.values(lessons);
  const known = id => typeof id === 'string' && Object.hasOwn(lessons,id);
  const count = (n,forms=['урок','урока','уроков']) => n+' '+forms[n%100>=11 && n%100<=14?2:n%10===1?0:n%10>=2 && n%10<=4?1:2];
  const duration = minutes => { const m = 5*Math.round(minutes/5); return [m>=60 ? Math.floor(m/60)+' ч':'', m%60 ? m%60+' мин':''].filter(Boolean).join(' ') || '0 мин'; };
  const sections = {overview:'Обзор',review:'Самопроверка',marks:'Закладки',notes:'Заметки',practice:'Практика',history:'История'};
  const date = t => new Date(t).toLocaleDateString('ru-RU',{day:'numeric', month:'long',year:'numeric'});
  const label = p => modules[p.mod]+' · '+p.num;
  const fold = t => t.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
  const validSection = (p,s) => typeof s === 'string' && Object.hasOwn(p.sections,s);
  const track = id => Object.hasOwn(paths,id);
  const tab = () => {
    const [active,lesson] = location.hash.slice(1).split('/');
    return {active:Object.hasOwn(sections,active)?active:'overview', lesson:known(lesson)?lesson:''};
  };
  const button = (action,id,text) => `<button class="btn small ghost" type="button" data-action="${action}" data-id="${id}">${text}</button>`;
  const rows = $('meRows'), find = $('meFind'), filter = $('meModule');
  let state, limit = 20;
  const warning = msg => { $('meWarning').textContent=msg; $('meWarning').hidden=false; };
  function measure() {
    const today = new Date();
    const day = Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())/86400000;
    const done = new Set(list(storageKey)), marks = new Set(list('a101-marks')), practice = new Set(list('a101-practice'));
    const recent = journal.combined(list('a101-recent')).filter(v=>known(v.id));
    const notes = list('a101-notes').filter(n=>journal.noteOK(n) && known(n.id)).sort((a,b)=>b.at-a.at);
    const repeats = read('a101-repeats',{}), answers = [];
    let total=0, right=0, due=0;
    for (const p of all) {
      const row = read(p.id+'-answers',{});
      let n=0, ok=0, misses=0, anchor='';
      for (const [k,[correct,size,section]] of Object.entries(p.questions)) {
        const a=row[k];
        if(!Number.isInteger(a) || a<0 || a>=size) continue;
        n++;
        if(a===correct){ok++; continue;}
        const r = repeats[p.id+':'+k];
        if (r?.step===5 || r?.due>day) continue;
        misses++;
        if (!anchor && validSection(p,section)) anchor=section;
      }
      if(n) answers.push({p,n,ok,misses,anchor});
      total+=n;right+=ok;due+=misses;
    }
    answers.sort((x,y)=>y.misses-x.misses || (y.n-y.ok)-(x.n-x.ok));
    const last = read('a101-last',{}), selected = read('a101-path','');
    const key = track(selected)?selected:'';
    const path = paths[key], start = read('a101-path-starts',{})[key];
    const skip = path && Number.isInteger(start) && start>0 && start<path.stages.length?start:0;
    const active = path ? path.stages.slice(skip).flat().filter(known).map(id=>lessons[id])
      : all.filter(p=>!route.core || !p.optional);
    const subset = new Set(active.map(p=>p.id));
    const href = (p, anchor='') => p.file+'.html'+(path && subset.has(p.id)?'?path='+key:'')
      +(validSection(p,anchor)?'#'+anchor:'');
    return {done, marks, practice, recent, notes, answers, due, total, right, last, key, path, active, href};
  }
  function summary() {
    const {active,done,last,href,key,path} = state;
    const left = active.filter(p=>!done.has(p.id)), n = active.length-left.length;
    const pct = active.length ? 100*n/active.length : 0;
    const previous = active.find(p=>p.id===last.id || p.file===last.file);
    const continuing = previous && !done.has(previous.id);
    const p = continuing ? previous : left[0];
    const section = continuing && validSection(previous,last.section) ? last.section : '';
    $('meLead').textContent = p?label(p):'Маршрут пройден';
    $('meTitle').textContent = p ? p.title : 'Вы прошли все уроки маршрута';
    $('meDetail').textContent = p?(section?'Раздел «'+p.sections[section]+'»':p.topic+' · '+duration(p.minutes)):
      'Вернитесь к заметкам или выберите новую тему.';
    $('meResume').textContent = (continuing?'Продолжить':p?(n?'Дальше по маршруту':'Начать обучение'):'К программе')+'  →';
    $('meResume').href = p ? href(p,section) : 'index.html#program';
    $('meRoute').textContent=path ? path.title : route.core?'Основной маршрут':'Весь курс';
    $('meArc').setAttribute('stroke-dasharray',pct+' 100');
    $('mePercent').textContent= (pct>0 && pct<1?'<1':Math.floor(pct))+'%';
    $('meDone').textContent='Пройдено '+n+' из '+active.length;
    $('meLeft').textContent=left.length?'Осталось читать ≈ '+duration(left.reduce((a,p)=>a+p.minutes,0)):'Все уроки прочитаны';
    $('meChoose').href=Object.keys(paths).length ? 'paths.html'+(key?'#'+key:''):'index.html#program';
    $('meChoose').textContent=path?'К маршруту →':Object.keys(paths).length?'Выбрать маршрут →':'К программе →';
    const {active:view}=tab();
    const stats={review:state.due,notes:state.notes.length,practice:all.filter(p=>state.practice.has(p.id)).length,
      marks:all.filter(p=>state.marks.has(p.id)).length};
    $('meTabs').innerHTML=Object.entries(sections).map(([k,name])=>`<a href="#${k}" ${view===k?'aria-current="page"':''}>${name}${stats[k]?'<small>'+stats[k]+'</small>':''}</a>`).join('');
  }
  function head(title,description,link='',text='') {
    $('meHeading').textContent=title;
    $('meHint').textContent=description;
    const a=$('meMore');
    a.hidden=!link; a.textContent=text; if (link) a.href=link;
  }
  function overview() {
    const {active,done,href}=state;
    head('Прогресс по модулям','Время рассчитано по непрочитанным урокам. Практика в него не входит.');
    rows.innerHTML=Object.entries(modules).map(([k,name])=>{
      const group=active.filter(p=>p.mod===k);
      if(!group.length)return '';
      const rest=group.filter(p=>!done.has(p.id)), n=group.length-rest.length;
      const link=rest.length?href(rest[0]):'course.html#'+k;
      return `<div class="me-module"><span class="me-symbol" aria-hidden="true">${CourseUI.volume(k) || k.toUpperCase()}</span>
        <div><a href="course.html#${k}">${esc(name)}</a>
        <div class="me-progress"><i style="width:${100*n/group.length}%"></i></div></div>
        <div class="me-fraction">${n} из ${group.length}<small>${rest.length?duration(rest.reduce((a,p)=>a+p.minutes,0)):'Готово'}</small></div>
        <a class="me-go" href="${link}" aria-label="${esc(name)} · ${rest.length?'первый непройденный урок':'к оглавлению'}">→</a></div>`;
    }).join('');
    const topics = new Map();
    for(const {p,misses} of state.answers) if(misses){
      const label=modules[p.mod]+' · '+p.topic;
      topics.set(label,(topics.get(label)||0)+misses);
    }
    if (state.total) rows.innerHTML += `<div class="me-recap"><h3>Самопроверка по всему курсу</h3>
      <p>С первого раза верно ${state.right} из ${state.total}. ${state.due?'К повторению — '+count(state.due,['вопрос','вопроса','вопросов'])+'.':'Сейчас повторять нечего.'}</p>
      ${[...topics].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,n])=>`<a href="#review">${esc(t)} · ${n}</a>`).join('')}</div>`;
  }
  function render() {
    const {active,lesson}=tab();
    const {marks,practice,notes,recent,answers,href}=state;
    $('meControls').hidden = active==='overview';
    if(active==='overview'){ overview();return; }
    let items=[], empty='', tools=Object.keys(paths).length>0;
    if(active==='review'){
      head('Самопроверка','Учитываются первые ответы во всех модулях. Сначала показаны уроки с вопросами для повторения.',
        tools?'review.html':'', 'К повторению →');
      items=answers.map(({p,n,ok,misses,anchor})=>({p,anchor:anchor||'check',
        info:'Верно '+ok+' из '+n+(misses?' · К повторению '+misses:'')}));
      empty='Ответьте на вопрос в любом уроке. Здесь появится результат.';
    }else if(active==='marks'){
      head('Закладки','Здесь остаются и уроки на выбор, даже когда включён основной маршрут.');
      items=all.filter(p=>marks.has(p.id)).map(p=>({p,actions:button('unmark',p.id,'Убрать из закладок')}));
      empty='Откройте панель прогресса в уроке и нажмите «В закладки».';
    }else if(active==='notes'){
      head(lesson?'Заметки к уроку '+lessons[lesson].num:'Мои заметки','Выделите фрагмент урока и нажмите «В заметки». Можно также записать мысль в панели прогресса.',
        lesson?'#notes':'','Все заметки →');
      items=notes.filter(n=>!lesson||n.id===lesson).map(n=>({p:lessons[n.id],anchor:n.section,note:n,info:date(n.at),
        actions:button('edit',n.key,'Изменить')+button('delete',n.key,'Удалить')}));
      empty='Здесь будут ваши записи и ссылки на разделы уроков.';
    }else if(active==='practice'){
      head('Выполненные задания','Задания отмечаются отдельно от чтения в разделе «Материалы» каждого урока.',
        tools?'practice.html':'index.html#program',tools?'К каталогу →':'Выбрать урок →');
      items=all.filter(p=>practice.has(p.id)).map(p=>({p,anchor:'materials',actions:button('undo',p.id,'Снять отметку')}));
      empty='Когда выполните задание, отметьте его в материалах урока.';
    }else if(active==='history'){
      head('Последние уроки','Здесь видны до 20 последних открытых уроков. Переходы к определениям и источникам пропускаются.');
      items=recent.map(v=>({p:lessons[v.id],info:date(v.at)}));
      if(!items.length && known(state.last.id))items=[{p:lessons[state.last.id],anchor:state.last.section}];
      empty='После первого урока здесь появится история чтения.';
    }
    find.placeholder=active==='notes'?'Поиск по тексту и цитатам':'Поиск по урокам';
    const query=fold(find.value);
    const visible=items.filter(({p,note})=>(!filter.value||filter.value===p.mod)
      && fold([p.title,p.topic,label(p),note?.quote,note?.text].join(' ')).includes(query));
    rows.innerHTML=visible.slice(0,limit).map(({p,anchor,note,info,actions})=>{
      const section=validSection(p,anchor)?' · '+p.sections[anchor]:'';
      return `<div class="me-row"><div class="me-kicker">${esc(label(p)+section)}</div>
        <a href="${href(p,anchor)}">${esc(p.title)}</a>${info?'<small>'+esc(info)+'</small>':''}
        ${note?.quote?'<blockquote>'+esc(note.quote)+'</blockquote>':''}
        ${note?'<p>'+esc(note.text)+'</p>':''}${actions?'<div class="me-actions">'+actions+'</div>':''}</div>`;
    }).join('') || '<p class="me-empty">'+(items.length?'По вашему запросу ничего не найдено.':empty)+'</p>';
    if (visible.length>limit)rows.innerHTML+=button('more','','Показать ещё');
  }
  function refresh() { state=measure();summary();render(); }
  for(const [key,name] of [['','Все модули'],...Object.entries(modules)])filter.add(new Option(name,key));
  filter.onchange=find.oninput=()=>{limit=20;render();};
  function remove(key,id) {
    if(!update(key,items=>items.filter(n=>key==='a101-notes'?n.key!==id:n!==id)))
      warning('Изменения не сохранились. Проверьте доступ к хранилищу браузера.');
  }
  rows.onclick=e=>{
    const b=e.target.closest('button[data-action]'); if(!b)return;
    const {action,id}=b.dataset;
    if(action==='more'){limit+=20;render();return;}
    if(action==='unmark')remove('a101-marks',id);
    if(action==='undo')remove('a101-practice',id);
    const note=state.notes.find(n=>n.key===id);
    if(!note)return;
    if(action==='edit')journal.edit(note,label(lessons[note.id]));
    if(action==='delete'){
      const dlg=$('meRemove');
      dlg.returnValue='cancel';
      dlg.onclose=()=>{if(dlg.returnValue==='delete')remove('a101-notes',id);};
      dlg.showModal();
    }
  };
  window.addEventListener('hashchange',()=>{
    find.value='';filter.value='';limit=20;refresh();
    $('meHeading').focus({preventScroll:true});
    $('meTabs').scrollIntoView({block:'start'});
  });
  let timer;
  window.addEventListener('storage',()=>{clearTimeout(timer);timer=setTimeout(refresh,100);});
  window.addEventListener('a101-journal',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  try { localStorage.getItem(storageKey); }
  catch { warning('Браузер ограничил хранение данных. Для сохранения прогресса откройте курс в обычном режиме.'); }
  refresh();
  if (location.hash) $('meTabs').scrollIntoView({block:'start'});
})();
