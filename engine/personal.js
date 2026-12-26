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
  const sections = {overview:'Обзор',practice:'Моя практика',review:'Самопроверка',badges:'Награды',marks:'Закладки',notes:'Заметки',history:'История'};
  const symbols = {overview:'list',practice:'cases',review:'check',badges:'medal',marks:'saved',notes:'book',history:'refresh'};
  const date = t => new Date(t).toLocaleDateString('ru-RU',{day:'numeric', month:'long',year:'numeric'});
  const label = p => modules[p.mod]+' · '+p.num;
  const fold = t => t.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
  const validSection = (p,s) => typeof s === 'string' && Object.hasOwn(p.sections,s);
  const tab = () => {
    const [active,lesson] = location.hash.slice(1).split('/');
    return {active:Object.hasOwn(sections,active)?active:'overview', lesson:known(lesson)?lesson:''};
  };
  const button = (action,id,text) => `<button class="btn small ghost" type="button" data-action="${action}" data-id="${id}">${text}</button>`;
  const rows = $('meRows'), find = $('meFind'), filter = $('meModule'), feedback = $('meFeedback');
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
    const icon = key => window.CourseUI.icon(symbols[key]);
    $('meCurrent').innerHTML=icon(view)+sections[view];
    $('meTabs').innerHTML=Object.entries(sections).map(([k,name])=>
      `<a href="#${k}" ${view===k?'aria-current="page"':''}>${icon(k)}${name}${stats[k]?'<small>'+stats[k]+'</small>':''}</a>`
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
    const labRow = (type,name)=>{
      const ids=labs[type], solved=state[type];
      const next=ids.find(id=>!solved.includes(id)) || solved[0];
      const url=type+'.html?task='+next+(key?'&path='+key:'');
      return '<a href="'+url+'">'+name+' · решено '+solved.length+' из '+ids.length+' →</a>';
    };
    const completed=cases.filter(c=>c.passed===c.steps).length;
    const studies=labs.investigations;
    const solved=studies.filter(id=>read('a101-wb-done-'+id,0)===1);
    const catalog='practice.html'+(key?'?path='+key:'');
    const started=cases.filter(c=>c.passed && c.passed<c.steps);
    $('mePractice').innerHTML=started.map(c=>'<a class="me-case" href="'+c.url+'">Продолжить кейс «'+esc(c.title)
      +'» · шаг '+(c.passed+1)+' из '+c.steps+' →</a>').join('')
      + '<a href="'+catalog+'#catalog">Задания к урокам · '+(items.length?'отмечено '+items.length+' из '+all.length:'пока нет отметок')+' →</a>'
      + labRow('sql','SQL') + labRow('ltv','LTV')
      + '<a href="cases.html">Кейсы · пройдено '+completed+' из '+cases.length+' →</a>'
      + '<a href="'+catalog+'#investigations">Исследования · завершено '+solved.length+' из '+studies.length+' →</a>';
  }
  function reviewInfo({n,ok,misses,fixed,later,nearest}){
    const lines=['С первой попытки верно '+ok+' из '+n];
    if(fixed) lines.push(fixed===1?'Ошибка исправлена':'Исправлено ошибок '+fixed);
    if(later){
      const next=new Date(nearest*86400000).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
      lines.push((later>1 || misses?'Отложено '+later+' · ':'')+'следующее повторение '+next);
    }
    if(misses) lines.push('К повторению '+misses);
    return lines.join('\n');
  }
  function overview() {
    const {active,done,href}=state;
    head('Прогресс по модулям','Время рассчитано по непрочитанным урокам. Практика в него не входит.');
    rows.innerHTML=Object.entries(modules).map(([k,name])=>{
      const group=active.filter(p=>p.mod===k);
      if(!group.length)return '';
      const rest=group.filter(p=>!done.has(p.id)), n=group.length-rest.length;
      const resume=state.next?.mod===k;
      const link=resume?state.url:rest.length?href(rest[0]):'course.html#'+k;
      return `<div class="me-module"><span class="me-symbol" aria-hidden="true">${CourseUI.volume(k) || k.toUpperCase()}</span>
        <div><a href="course.html#${k}">${esc(name)}</a>
        <div class="me-progress"><i style="width:${100*n/group.length}%"></i></div></div>
        <div class="me-fraction">${n} из ${group.length}<small>${rest.length?duration(rest.reduce((a,p)=>a+p.minutes,0)):'Готово'}</small></div>
        <a class="me-go" href="${link}" aria-label="${esc(name)} · ${resume?'продолжить обучение':rest.length?'первый непройденный урок':'к оглавлению'}">→</a></div>`;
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
    $('meQuick').hidden = active!=='overview' || !shortIds.length;
    if (!$('meQuick').hidden) quickPractice();
    $('mePractice').hidden = active!=='practice';
    $('meControls').hidden = true;
    if(active==='overview'){
      overview();
      if(state.awards)rows.insertAdjacentHTML('beforeend',window.A101.badgeShelf.preview(state.awards));
      return;
    }
    if(active==='badges'){
      head('Коллекция наград','Откройте значок, чтобы узнать условия и перейти к следующему заданию.');
      if(state.awards)window.A101.badgeShelf.show(state.awards);
      else rows.textContent='Не удалось загрузить коллекцию. Обновите страницу.';
      return;
    }
    let items=[], empty='', tools=Object.keys(paths).length>0;
    if(active==='review'){
      head('Самопроверка','Учитываются первые ответы во всех модулях. Сначала показаны уроки с вопросами для повторения.',
        tools?'review.html':'', 'К повторению →');
      items=answers.map(answer=>({p:answer.p,anchor:answer.anchor||'check',
        info:reviewInfo(answer), actions:answer.misses && tools?'<a href="review.html">Повторить →</a>':''}));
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
      head('Моя практика','Здесь собраны результаты по всем модулям.',
        tools?'practice.html'+(state.key?'?path='+state.key:''):'index.html#program',tools?'К каталогу →':'Выбрать урок →');
      items=all.filter(p=>practice.has(p.id)).map(p=>({p,anchor:'materials',actions:button('undo',p.id,'Снять отметку')}));
      practiceSummary(items);
      empty='Задание к уроку можно отметить в каталоге или в разделе «Материалы».';
    }else if(active==='history'){
      head('Последние уроки','Здесь видны до 20 последних открытых уроков. Переходы к определениям и источникам пропускаются.');
      items=recent.map(v=>({p:lessons[v.id],info:date(v.at)}));
      if(!items.length && known(state.last.id))items=[{p:lessons[state.last.id],anchor:state.last.section}];
      empty='После первого урока здесь появится история чтения.';
    }
    $('meControls').hidden = !items.length;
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
    }).join('');
    if(!visible.length){
      const current=state.next || state.previous || state.active[0];
      const lessonLink=current ? '<a href="'+href(current,state.next===current?state.section:state.last.section)+'">К текущему уроку →</a>' : '';
      rows.innerHTML=items.length
        ? '<p class="me-empty">По вашему запросу ничего не найдено.</p>'+button('reset','','Сбросить фильтры')
        : '<p class="me-empty">'+empty+'</p>'+lessonLink;
    }
    if (visible.length>limit)rows.innerHTML+=button('more','','Показать ещё');
  }
  function refresh() {
    state=measure();
    if(window.A101.badgeShelf)state.awards=window.CourseBadges.collect();
    if(state.awards?.failed)warning('Награды видны, но браузер не смог сохранить коллекцию.');
    summary();render();
  }
  for(const [key,name] of [['','Все модули'],...Object.entries(modules)])filter.add(new Option(name,key));
  filter.onchange=find.oninput=()=>{limit=20;feedback.replaceChildren();render();};
  function remove(key,id) {
    if(!update(key,items=>items.filter(n=>key==='a101-notes'?n.key!==id:n!==id))){
      warning('Изменения не сохранились. Проверьте доступ к хранилищу браузера.');
      return;
    }
    if(key==='a101-notes')return;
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
    if(action==='reset'){
      find.value='';filter.value='';limit=20;
      render();find.focus();return;
    }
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
  const showData = () => $('local-data').scrollIntoView({block:'start'});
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
    feedback.replaceChildren();
    if(location.hash==='#local-data'){showData();return;}
    find.value='';filter.value='';limit=20;refresh();
    showSection(true);
  });
  let timer;
  window.addEventListener('storage',()=>{clearTimeout(timer);timer=setTimeout(refresh,100);});
  window.addEventListener('a101-local-cleared',()=>{
    feedback.replaceChildren();
    find.value='';filter.value='';limit=20;
    history.replaceState(null,'','#local-data');
  });
  window.addEventListener('a101-journal',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  try { localStorage.getItem(storageKey); }
  catch { warning('Браузер ограничил хранение данных. Для сохранения прогресса откройте курс в обычном режиме.'); }
  refresh();
  if (location.hash==='#local-data') showData();
  else if (location.hash && tab().active!=='overview') showSection(false);
})();
