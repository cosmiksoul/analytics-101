/* Локальный кабинет. Последний открытый урок и отметка «пройдено» независимы. */
(() => {
  'use strict';
  const { lessons, modules, paths, storageKey, route, journal, labs, caseCards, shortTasks } = window.A101;
  const {read,list,update} = journal, $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
  const all = Object.values(lessons);
  const known = id => typeof id === 'string' && Object.hasOwn(lessons,id);
  const count = (n,forms=['урок','урока','уроков']) => n+' '+forms[n%100>=11 && n%100<=14?2:n%10===1?0:n%10>=2 && n%10<=4?1:2];
  const duration = minutes => { const m = 5*Math.round(minutes/5); return [m>=60 ? Math.floor(m/60)+' ч':'', m%60 ? m%60+' мин':''].filter(Boolean).join(' ') || '0 мин'; };
  const sections = {overview:'Обзор',practice:'Моя практика',review:'Самопроверка',badges:'Награды',marks:'Закладки',notes:'Заметки',history:'История',obsidian:'Obsidian и ИИ'};
  const symbols = {overview:'list',practice:'cases',review:'check',badges:'medal',marks:'saved',notes:'book',history:'refresh',obsidian:'download'};
  const questions = n => count(n,['вопрос','вопроса','вопросов']);
  const icon = key => window.CourseUI.icon(key);
  const book = key => `<span class="me-symbol" aria-hidden="true">${CourseUI.volume(key) || esc(key.toUpperCase())}</span>`;
  const bar = (n,total) => `<span class="me-progress" aria-hidden="true"><i style="width:${total?100*n/total:0}%"></i></span>`;
  function date(t) {
    const now=new Date(), d=new Date(t);
    if(d.toDateString()===now.toDateString())return 'Сегодня';
    now.setDate(now.getDate()-1);
    if(d.toDateString()===now.toDateString())return 'Вчера';
    return d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  }
  const label = p => modules[p.mod]+' · '+p.num;
  const fold = t => t.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
  const validSection = (p,s) => typeof s === 'string' && Object.hasOwn(p.sections,s);
  const tab = () => {
    const [active,lesson] = location.hash.slice(1).split('/');
    return {active:Object.hasOwn(sections,active)?active:'overview', lesson:known(lesson)?lesson:''};
  };
  const actions={
    unmark:['Убрать из закладок','M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z M9 9h6'],
    undo:['Снять отметку о выполнении','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6'],
    edit:['Изменить заметку','m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1Z M14 6l4 4'],
    delete:['Удалить заметку','M3 6h18M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7']
  };
  function action(key,id,p) {
    const [text,path]=actions[key];
    return `<button type="button" data-action="${key}" data-id="${esc(id)}" title="${text}" aria-label="${text} · ${esc(p.title)}">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`;
  }
  const rows = $('meRows'), find = $('meFind'), filter = $('meModule'), feedback = $('meFeedback');
  const dueOnly = $('meDue');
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
      let fixed=0, later=0, nearest=Infinity;
      for (const [k,[correct,size,section]] of Object.entries(p.questions)) {
        const a=row[k];
        if(!Number.isInteger(a) || a<0 || a>=size) continue;
        n++;
        if(a===correct){ok++; continue;}
        const r = repeats[p.id+':'+k];
        if(Number.isInteger(r?.step) && r.step>0 && r.step<=5 && Number.isInteger(r.due)){
          fixed++;
          if(r.step===5) continue;
          if(r.due>day){
            later++;
            nearest=Math.min(nearest,r.due);
            continue;
          }
        }
        misses++;
        if (!anchor && validSection(p,section)) anchor=section;
      }
      if(n) answers.push({p,n,ok,misses,anchor,fixed,later,nearest});
      total+=n;right+=ok;due+=misses;
    }
    answers.sort((x,y)=>y.misses-x.misses || (y.n-y.ok)-(x.n-x.ok));
    const cases=caseCards.map(c=>{
      const steps=labs.cases[c.key], saved=read('a101-case-'+c.key,0);
      const passed=Number.isInteger(saved) && saved>=0 && saved<=steps ? saved : 0;
      return {...c,steps,passed,url:'cases.html?case='+c.key+'&step='+(passed+1)};
    });
    const solved=type=>labs[type].filter(id=>read('a101-'+type+'-ok-'+id,0)===1);
    return {done, marks, practice, recent, notes, answers, due, total, right, cases, sql:solved('sql'), ltv:solved('ltv'),
      ...window.A101.continuation(lessons, done)};
  }
  function summary() {
    const {active,left,key,path,continuing,next:p,section,url} = state;
    const n = active.length-left.length;
    const pct = active.length ? 100*n/active.length : 0;
    $('meLead').textContent = p?label(p):'Маршрут пройден';
    $('meTitle').textContent = p ? p.title : 'Вы прошли все уроки маршрута';
    $('meDetail').textContent = p?(section?'Раздел «'+p.sections[section]+'»':p.topic+' · '+duration(p.minutes)):
      'Вернитесь к заметкам или выберите новую тему.';
    $('meResume').textContent = (p ? continuing || n ? 'Продолжить' : 'Начать обучение' : 'Перейти к практике')+'  →';
    $('meResume').href = url;
    window.A101.showPrevious(state);
    $('meRoute').textContent=path ? path.title : route.core?'Основной маршрут':'Весь курс';
    $('meArc').setAttribute('stroke-dasharray',pct+' 100');
    $('meArc').style.visibility=n?'visible':'hidden';
    $('mePercent').textContent= (pct>0 && pct<1?'<1':Math.floor(pct))+'%';
    $('meDone').textContent='Прочитано уроков '+n+' из '+active.length;
    $('meLeft').textContent=left.length?'Осталось читать ≈ '+duration(left.reduce((a,p)=>a+p.minutes,0)):'Все уроки прочитаны';
    $('meChoose').href=Object.keys(paths).length ? 'paths.html'+(key?'#'+key:''):'index.html#program';
    $('meChoose').textContent=path?'К маршруту →':Object.keys(paths).length?'Выбрать маршрут →':'К программе →';
    const {active:view}=tab();
    const stats={badges:state.awards?.won.length,review:state.due,notes:state.notes.length,
      marks:all.filter(p=>state.marks.has(p.id)).length};
    $('meCurrent').innerHTML=icon(symbols[view])+sections[view];
    $('meTabs').innerHTML=Object.entries(sections).map(([k,name])=>
      `<a href="#${k}" ${view===k?'aria-current="page"':''}>${icon(symbols[k])}${name}${stats[k]?'<small>'+stats[k]+'</small>':''}</a>`
    ).join('');
    $('meSummary').hidden=view!=='overview';
  }
  function head(title,description,link='',text='') {
    $('meHeading').textContent=title;
    $('meHint').textContent=description;
    const a=$('meMore');
    a.hidden=!link; a.textContent=text; if (link) a.href=link;
  }
  const shortIds = Object.keys(shortTasks);
  function pickShortTask(pending) {
    const {active, next, continuing, previous, recent, done} = state;
    const candidates = active.filter(p => pending(p.id));
    if (!candidates.length) return;
    // Если задание к уроку длиннее 15 минут, сначала ищем короткое в той же главе.
    const current = !continuing && active.includes(previous) ? previous : next;
    if (candidates.includes(current)) return current;
    const related = current && candidates.find(p => p.mod === current.mod && p.topic === current.topic);
    if (related) return related;
    const familiar = recent.map(v => lessons[v.id]).find(p => candidates.includes(p))
      || candidates.find(p => done.has(p.id));
    const start = next ? active.indexOf(next) : 0;
    return familiar || active.slice(start).find(p => pending(p.id)) || candidates[0];
  }
  function quickPractice() {
    const {active, practice, key} = state;
    const pending = id => Object.hasOwn(shortTasks,id) && !practice.has(id);
    const task = pickShortTask(pending);
    const more = $('meQuickMore'), hint = $('meQuickHint');
    const anyLeft = shortIds.some(pending);
    const browse = new URLSearchParams({time:'15', status:anyLeft ? 'new' : 'done'});
    if (key) browse.set('path', key);
    more.href = 'practice.html?' + browse;
    more.textContent = anyLeft ? 'Короткие задания по всему курсу' : 'Повторить задание';
    $('meQuickTask').hidden = !task;
    const members = new Set(active.map(p=>p.id));
    const onRoute = state.cases.filter(c=>c.passed<c.steps && members.has(c.lessons[c.passed]));
    const online = onRoute.find(c=>c.passed) || onRoute[0]
      || state.cases.find(c=>c.passed<c.steps) || state.cases[0];
    const alternative = $('meNoInstall');
    alternative.href = online?.url || 'cases.html';
    alternative.textContent = 'Без установки · '+(!online ? 'Кейсы' : online.passed===online.steps ? 'Разбор кейса'
      : online.passed ? 'Продолжить кейс' : 'Открыть кейс')+' →';
    alternative.title = online?.title || '';
    if (!task) {
      hint.textContent = !anyLeft ? 'Вы выполнили все короткие задания курса.'
        : active.some(p => Object.hasOwn(shortTasks,p.id)) ? 'Вы выполнили все короткие задания на этом маршруте.'
        : 'В этой части маршрута нет коротких заданий.';
      return;
    }
    hint.textContent = '';
    const {action,tools,browser} = shortTasks[task.id];
    $('meQuickLabel').textContent = browser ? label(task) + ' · в браузере без установки'
      : [label(task), ...tools, 'скачать файлы'].join(' · ');
    // На прямой ссылке фильтр «Осталось выполнить» скрыл бы решение сразу после отметки.
    const link = $('meQuickOpen');
    link.href = state.practiceHref(task);
    link.textContent = (action || task.title) + '\u00a0→';
  }
  function practiceSummary(items){
    const {cases,key}=state;
    const link = (name,symbol,url,done,total) =>
      `<a href="${esc(url)}" class="me-kind"><span class="me-kind-name">${icon(symbol)}${name}</span>${bar(done,total)}
        <span class="me-score">${done} из ${total}</span>${icon('right')}</a>`;
    const lab = type=>{
      const ids=labs[type], solved=state[type];
      const next=ids.find(id=>!solved.includes(id)) || solved[0];
      return link(type.toUpperCase(),type,type+'.html?task='+next+(key?'&path='+key:''),solved.length,ids.length);
    };
    const completed=cases.filter(c=>c.passed===c.steps).length;
    const studies=labs.investigations;
    const solved=studies.filter(id=>read('a101-wb-done-'+id,0)===1);
    const catalog='practice.html'+(key?'?path='+key:'');
    const started=cases.filter(c=>c.passed && c.passed<c.steps);
    $('mePractice').innerHTML=started.map(c=>`<a class="me-case" href="${esc(c.url)}">
      <span>Продолжить кейс · шаг ${c.passed+1} из ${c.steps}</span><strong>${esc(c.title)}</strong>${icon('right')}</a>`).join('')
      + link('Задания к урокам','book',catalog+'#catalog',items.length,all.length)
      + lab('sql') + lab('ltv')
      + link('Кейсы','cases','cases.html',completed,cases.length)
      + link('Исследования','search',catalog+'#investigations',solved.length,studies.length);
  }
  function reviewInfo({n,ok,misses,fixed,later,nearest}){
    const lines=['С первой попытки верно '+ok+' из '+n];
    if(fixed) lines.push(fixed===1?'Ошибка исправлена':'Исправлено ошибок '+fixed);
    if(later){
      const next=new Date(nearest*86400000).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
      lines.push((later>1 || misses?'Отложено '+later+' · следующее повторение ':'Следующее повторение ')+next);
    }
    return lines.join('\n');
  }
  function overview(){
    const {active,done,href}=state;
    head('Прогресс по модулям','Время на чтение оставшихся уроков указано без практики.');
    rows.innerHTML=Object.entries(modules).map(([k,name])=>{
      const group=active.filter(p=>p.mod===k);
      if(!group.length)return '';
      const rest=group.filter(p=>!done.has(p.id)), n=group.length-rest.length;
      const resume=state.next?.mod===k;
      const link=resume?state.url:rest.length?href(rest[0]):'course.html#'+k;
      const verb=!rest.length?'Оглавление':(n || (resume && state.continuing))?'Продолжить':'Начать';
      return `<div class="me-module" data-module="${k}">${book(k)}
        <div>${rest.length?'<a href="course.html#'+k+'">'+esc(name)+'</a>':'<strong>'+esc(name)+'</strong>'}${bar(n,group.length)}</div>
        <div class="me-fraction">${n} из ${group.length}<small>${rest.length?'≈ '+duration(rest.reduce((a,p)=>a+p.minutes,0)):'Готово'}</small></div>
        <a class="me-go" href="${link}" aria-label="${verb} · ${esc(name)}">${verb}${icon('right')}</a></div>`;
    }).join('');
    if(state.total)rows.insertAdjacentHTML('beforeend',`<a href="#review" class="me-recap">
      ${icon('check')}<span><b>${state.due?'К повторению · '+questions(state.due):'Самопроверка'}</b>
      <small>С первого раза верно ${state.right} из ${state.total}${state.due?'':'. Сейчас повторять нечего.'}</small></span>${icon('right')}</a>`);
  }
  function emptyState(active,lesson,filtered){
    const target=lessons[lesson] || state.next || state.previous || state.active[0];
    const url=target && state.href(target,target===state.next?state.section:target===state.previous?state.last.section:'');
    const hints={
      marks:['Пока нет закладок','Нажмите «В закладки» в панели прогресса урока, чтобы вернуться к нему позже.'],
      notes:[lesson?'В этом уроке нет заметок':'Пока нет заметок','Выделите фрагмент урока и нажмите «В заметки». Можно записать и свою мысль.'],
      history:['История пока пуста','Здесь появятся последние 20 уроков, которые вы откроете.'],
      practice:['Пока нет отметок','Отметьте задание как выполненное в каталоге или в разделе «Материалы» урока.'],
      review:['Пока нет ответов','Ответьте на вопросы в конце урока. Здесь вы увидите результат и узнаете, что пора повторить.']
    };
    const [title,text]=filtered?['Ничего не найдено','Попробуйте другой запрос или измените фильтры.']:hints[active];
    return `<div class="me-empty">
      <span class="me-empty-art" aria-hidden="true">${book(target?.mod || 'da')}${icon(filtered?'search':symbols[active])}</span>
      <strong>${title}</strong><p>${text}</p>
      ${!filtered && url && active!=='practice'?'<a href="'+url+'">'+(lesson?'К этому уроку':'К текущему уроку')+' →</a>':''}</div>`;
  }
  function renderList(active,lesson,items) {
    $('meControls').hidden=!items.length;
    const within=new Set(items.map(({p})=>p.mod));
    // Если убрали последнюю закладку в модуле, сохраняем фильтр до сброса или отмены.
    if(filter.value)within.add(filter.value);
    const available=Object.keys(modules).filter(k=>within.has(k));
    if(filter.dataset.keys!==available.join(',')){
      const selected=filter.value;
      filter.replaceChildren(new Option('Все модули',''),...available.map(k=>new Option(modules[k],k)));
      filter.value=selected;
      filter.dataset.keys=available.join(',');
    }
    $('meScope').hidden=available.length<2 && !filter.value;
    $('meRepeat').hidden=active!=='review' || !state.due;
    if($('meRepeat').hidden)dueOnly.checked=false;
    find.placeholder=active==='notes'?'Поиск в заметках':'Поиск по урокам';
    find.setAttribute('aria-label',active==='notes'?'Поиск по заметкам, цитатам и урокам':find.placeholder);
    const query=fold(find.value);
    const visible=items.filter(({p,note,anchor,misses})=>(!filter.value||filter.value===p.mod)
      && (!dueOnly.checked || misses)
      && fold([p.title,p.topic,label(p),validSection(p,anchor)?p.sections[anchor]:'',note?.quote,note?.text].join(' ')).includes(query));
    $('meResults').hidden=!items.length || !(query || filter.value || dueOnly.checked);
    $('meCount').textContent=(filter.value?modules[filter.value]+' · ':'')+'Найдено '+visible.length+' из '+items.length;
    if(!visible.length){
      rows.innerHTML=emptyState(active,lesson,!!items.length);
      return;
    }
    let previousDay='';
    rows.innerHTML=visible.slice(0,limit).map(({p,anchor,note,info,buttons,at,misses})=>{
      const section=validSection(p,anchor) && active!=='practice'?' · '+p.sections[anchor]:'';
      let group='',time='';
      if(at){
        const day=date(at);
        if(previousDay!==day)group=`<h3 class="me-day">${day}</h3>`;
        previousDay=day;
        const d=new Date(at);
        time=`<time datetime="${d.toISOString()}">${d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</time>`;
      }
      return `${group}<article class="me-row me-${active}">${note?'':book(p.mod)}
        <a href="${state.href(p,anchor)}"><span class="me-kicker">${esc(label(p)+section)}</span>${esc(p.title)}</a>
        ${info?'<small>'+esc(info)+'</small>':''}${time}
        ${misses?'<span class="me-due">К повторению '+questions(misses)+'</span>':''}
        ${note?.quote?'<blockquote>'+esc(note.quote)+'</blockquote>':''}
        ${note?'<p>'+esc(note.text)+'</p>':''}${buttons?'<div class="me-actions">'+buttons+'</div>':''}</article>`;
    }).join('');
    if(visible.length>limit)rows.insertAdjacentHTML('beforeend',
      `<button class="btn ghost me-more" type="button" data-action="more">Показать ещё ${Math.min(visible.length-limit,20)}</button>`);
  }
  const vault = window.A101.personalObsidian(measure);
  function render() {
    const {active,lesson}=tab();
    $('meMore').classList.toggle('me-start-review',active==='review' && state.due>0);
    const {marks,practice,notes,recent,answers}=state;
    $('meQuick').hidden = active!=='overview' || !shortIds.length;
    if (!$('meQuick').hidden) quickPractice();
    $('mePractice').hidden = $('meCompleted').hidden = active!=='practice';
    $('meControls').hidden = $('meResults').hidden = true;
    $('obsidian').hidden=active!=='obsidian';
    if(active==='obsidian'){
      rows.replaceChildren();
      vault(state);
      head('Экспорт в Obsidian и для ИИ','', $('vaultEmpty').hidden?'download.html':'','Учебник без личных данных →');
      return;
    }
    if(active==='overview'){
      overview();
      if(state.awards)rows.insertAdjacentHTML('beforeend',window.A101.badgeShelf.preview(state.awards));
      return;
    }
    if(active==='badges'){
      head('Коллекция наград','Откройте значок, чтобы узнать, как его получить.');
      if(state.awards)window.A101.badgeShelf.show(state.awards);
      else rows.textContent='Не удалось загрузить коллекцию. Обновите страницу.';
      return;
    }
    let items=[];
    const tools=Object.keys(paths).length>0;
    if(active==='review'){
      const {right,total,due}=state;
      head('Результаты',total?'С первой попытки верно '+right+' из '+total+'. '+(due?'Пора повторить '+questions(due)+'.':'Сейчас повторять нечего.'):'',
        tools && total?'review.html':'',due?'Повторить →':'К повторению →');
      items=answers.map(answer=>({p:answer.p,anchor:answer.anchor||'check',misses:answer.misses,info:reviewInfo(answer)}));
    }else if(active==='marks'){
      head('Сохранённые уроки','');
      items=all.filter(p=>marks.has(p.id)).map(p=>({p,buttons:action('unmark',p.id,p)}));
    }else if(active==='notes'){
      head(lesson?'Заметки к уроку '+lessons[lesson].num:'Мои заметки','',lesson?'#notes':'','Все заметки →');
      items=notes.filter(n=>!lesson||n.id===lesson).map(n=>({p:lessons[n.id],anchor:n.section,note:n,info:date(n.at),
        buttons:action('edit',n.key,lessons[n.id])+action('delete',n.key,lessons[n.id])}));
    }else if(active==='practice'){
      head('Виды заданий',state.key?'Здесь учтены все задания курса, включая те, что не входят в ваш маршрут.':'',
        tools?'practice.html'+(state.key?'?path='+state.key:''):'index.html#program',tools?'К каталогу →':'Выбрать урок →');
      items=all.filter(p=>practice.has(p.id)).map(p=>({p,anchor:'materials',buttons:action('undo',p.id,p)}));
      practiceSummary(items);
    }else if(active==='history'){
      head('Последние уроки',recent.length?'В истории до 20 уроков. Переходы к терминам и источникам не учитываются.':'');
      items=recent.map(v=>({p:lessons[v.id],at:v.at,anchor:v.id===state.last.id?state.last.section:''}));
      if(!items.length && known(state.last.id))items=[{p:lessons[state.last.id],anchor:state.last.section}];
    }
    renderList(active,lesson,items);
  }
  function refresh() {
    state=measure();
    if(window.A101.badgeShelf)state.awards=window.CourseBadges.collect();
    if(state.awards?.failed)warning('Награды видны, но браузер не смог сохранить коллекцию.');
    summary();render();
  }
  function reset(){
    find.value='';filter.value='';dueOnly.checked=false;limit=20;
    feedback.replaceChildren();
  }
  filter.onchange=find.oninput=dueOnly.onchange=()=>{limit=20;feedback.replaceChildren();render();};
  $('meReset').onclick=()=>{reset();render();find.focus();};
  function remove(key,id) {
    if(!update(key,items=>items.filter(n=>n!==id))){
      warning('Изменения не сохранились. Проверьте доступ к хранилищу браузера.');
      return;
    }
    const mark=key==='a101-marks';
    const restore=document.createElement('button');
    restore.type='button';
    restore.className='btn small ghost';
    restore.textContent='Отменить';
    feedback.replaceChildren(label(lessons[id])+(mark?' · Закладка удалена':' · Отметка о выполнении снята'),restore);
    restore.onclick=()=>{
      // В другой вкладке список мог измениться. Возвращаем только одну запись.
      if(!update(key,items=>items.includes(id)?items:[...items,id])){
        warning('Не удалось вернуть отметку. Проверьте доступ к хранилищу браузера.');
        return;
      }
      feedback.textContent=mark?'Закладка восстановлена.':'Отметка восстановлена.';
      (rows.querySelector('[data-id="'+id+'"]') || $('meHeading')).focus();
    };
    restore.focus();
  }
  rows.onclick=e=>{
    const b=e.target.closest('button[data-action]'); if(!b)return;
    const {action,id}=b.dataset;
    if(action==='more'){
      const first=limit;
      limit+=20;render();
      rows.querySelectorAll('.me-row > a')[first]?.focus();
      return;
    }
    if(action==='unmark')remove('a101-marks',id);
    if(action==='undo')remove('a101-practice',id);
    const note=state.notes.find(n=>n.key===id);
    if(!note)return;
    if(action==='edit'){
      journal.edit(note,label(lessons[note.id]));
      document.querySelector('.jn-dialog[open]')?.addEventListener('close',()=>{
        (rows.querySelector('[data-id="'+id+'"]') || $('meHeading')).focus();
      },{once:true});
    }
    if(action==='delete'){
      const dlg=$('meRemove');
      $('meQuote').textContent=note.text;
      const index=[...rows.querySelectorAll('[data-action=delete]')].indexOf(b);
      dlg.returnValue='cancel';
      dlg.onclose=()=>{
        $('meQuote').textContent='';
        if(dlg.returnValue!=='delete')return;
        // Пока открыто подтверждение, заметку могли отредактировать в соседней вкладке.
        let changed=false;
        const ok=update('a101-notes',items=>items.filter(n=>{
          if(n?.key!==id)return true;
          changed=n.at!==note.at || n.text!==note.text;
          return changed;
        }));
        if(!ok)warning('Не удалось удалить заметку. Проверьте доступ к хранилищу браузера.');
        else feedback.textContent=changed?'Заметка изменилась в другой вкладке. Мы сохранили новую версию.':'Заметка удалена.';
        const links=rows.querySelectorAll('.me-row > a');
        (links[Math.min(index,links.length-1)] || $('meHeading')).focus();
      };
      dlg.showModal();
    }
  };
  const dataButton=$('meDataTitle');
  function setData(open) {
    $('meDataBody').hidden=!open;
    dataButton.setAttribute('aria-expanded',String(open));
  }
  function showData(){
    setData(true);
    dataButton.focus({preventScroll:true});
    $('local-data').scrollIntoView({block:'start'});
  }
  // В кабинете открываем настройки на месте. Ссылки извне по-прежнему ведут на #local-data.
  document.querySelector('#loginNote a[href="#local-data"]')?.addEventListener('click',e=>{
    if(e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    showData();
  });
  dataButton.onclick=()=>{
    if($('meDataBody').hidden)showData();
    else {
      setData(false);
      if(location.hash==='#local-data')history.replaceState(null,'','#overview');
    }
  };
  const toggle = $('meSwitch'), menu = toggle.parentElement;
  const closeMenu = () => toggle.setAttribute('aria-expanded','false');
  toggle.onclick = () => toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu();});
  menu.addEventListener('focusout',e=>{if(!menu.contains(e.relatedTarget))closeMenu();});
  menu.addEventListener('keydown',e=>{
    if(e.key==='Escape' && toggle.getAttribute('aria-expanded')==='true'){
      closeMenu();
      toggle.focus();
    }
  });
  const showSection = focus => {
    closeMenu();
    if(focus) $(tab().active==='overview'?'meTitle':'meHeading').focus({preventScroll:true});
    window.scrollTo({top:0});
  };
  $('meTabs').onclick = e=>{
    const a=e.target.closest('a');
    if(!a)return;
    closeMenu();
    if(a.hash===location.hash) showSection(true);
  };
  window.addEventListener('hashchange',()=>{
    reset();refresh();
    if(location.hash==='#local-data'){showData();return;}
    setData(false);
    showSection(true);
  });
  let timer;
  window.addEventListener('storage',()=>{clearTimeout(timer);timer=setTimeout(refresh,100);});
  window.addEventListener('a101-local-cleared',()=>{
    reset();
    history.replaceState(null,'','#local-data');
    setData(true);
  });
  window.addEventListener('a101-journal',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  try { localStorage.getItem(storageKey); }
  catch { warning('Браузер ограничил хранение данных. Для сохранения прогресса откройте курс в обычном режиме.'); }
  refresh();
  if (location.hash==='#local-data') showData();
  else if (location.hash && tab().active!=='overview') showSection(false);
})();
