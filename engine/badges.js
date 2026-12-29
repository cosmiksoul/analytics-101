// Write only to the local profile. The signed-in progress client handles transfer.
const key = 'a101-badges-v1';
const {files, chapters, paths, labs} = catalog;
const ids = Object.keys(files);
const names = {da:'Анализ данных', bi:'Визуализация и BI', de:'Инженерия данных', ml:'Машинное обучение', ai:'AI-инженерия', team:'Аналитик в команде'};
const groups = {module:'Модули', path:'Маршруты', practice:'Практика', explore:'Исследования', streak:'Серии', chapter:'Главы'};
const own = (obj, k) => Object.hasOwn(obj,k);
const read = (k,fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
};
function knownList(k) {
  const arr = read(k,[]);
  return new Set(Array.isArray(arr) ? arr.filter(id=>typeof id==='string' && own(files,id)) : []);
}
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const day = () => {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
};
function loadState() {
  const s = read(key,{});
  return {...studyRuns(s),
    won:Array.isArray(s.won) ? s.won.filter(k=>typeof k==='string') : []};
}
function registerDay(s, today) {
  // A local calendar day has one vote, including on daylight-saving transitions.
  Object.assign(s,studyRuns(s,{last:today,chain:1}));
}
const file = id => files[id]+'.html';
const first = file(ids[0]);
const streakLevels = [3,7,14,30];
const features = [
  ['pin','Под рукой','Добавьте урок в закладки.',first,'bookmark','da'],
  ['note','Своя мысль','Сохраните заметку в любом уроке.',first,'pencil','ai'],
  ['map','Картограф','Выберите главу на карте знаний.','map.html','map','de'],
  ['term','Словарный запас','Откройте подсказку к термину в тексте урока.',first+'#brief','book','ml'],
  ['replay','Другой темп','Измените скорость разбора в начале урока.',first+'#idea','play','bi'],
  ['survey','Голос читателя','Ответьте на вопросы об учебнике и отправьте анкету.','survey.html','chat','da'],
  ['consent','Помощь проекту','Разрешите сбор статистики в этом браузере. Это добровольно. Если позже отключить сбор, значок останется.','privacy.html#statistics','signal','de']
];
function describe(s, trigger) {
  const items = [];
  function add(id,group,title,detail,now,goal,link,icon,tone,extra={}) {
    items.push({id,group,title,detail,now:Math.min(goal,now),goal,link,icon,tone,...extra});
  }
  const done=knownList(catalog.done), tasks=knownList('a101-practice');
  function courseItem(id,group,title,list,detail,extra) {
    const left=list.filter(pid=>!done.has(pid));
    add(id,group,title,detail,list.length-left.length,list.length,
      file(left[0] || list[0]) + (group==='path' ? '?path='+extra.route : ''),
      extra.icon,extra.tone,{...extra,missing:left[0],lesson:true});
  }
  for(const mod of Object.keys(catalog.modules)){
    const list=ids.filter(pid=>pid.startsWith(mod+'-'));
    courseItem('module-'+mod,'module',names[mod],list,
      mod==='team' ? 'Пройдите все 18 уроков модуля «Аналитик в команде».' : 'Пройдите весь модуль, включая уроки на выбор.',
      {tone:mod,icon:mod,mod});
  }
  const routeSymbols={analyst:['compass','da'],product:['target','bi'],bi:['chart','bi'],engineer:['gear','de'],
    science:['flask','ml'],ai:['chip','ai'],manager:['flag','da']};
  for (const [k,p] of Object.entries(paths)){
    const [icon,tone]=routeSymbols[k] || ['compass','da'];
    courseItem('path-'+k,'path',p.title,p.stages.flat(),
      'Пройдите все уроки маршрута. Уроки, отмеченные в других маршрутах, тоже засчитываются.',{tone,icon,route:k});
  }
  const next=ids.find(id=>!done.has(id)) || ids[0];
  add('first','practice','Первый шаг','Отметьте пройденным свой первый урок.',done.size,1,file(next),'flag','da');
  for(const [n,title,tone,icon] of [[1,'К делу','de','pencil'],[5,'Пять решений','bi','tool'],[25,'Практик','ml','cup']]){
    const id=ids.find(k=>!tasks.has(k));
    add('task-'+n,'practice',title,'Выполните задания к урокам и поставьте отметки в каталоге.',
      tasks.size,n,'practice.html'+(id?'#'+id:''),icon,tone);
  }
  for (const [k,prefix,icon,tone] of [['sql','SQL','sql','da'],['ltv','LTV','chart','de'],['cases','Кейсы','case','bi']]) {
    const all=k==='cases'?Object.keys(labs.cases):labs[k];
    if(!all?.length)continue;
    const pending=all.filter(id=>k==='cases'?read('a101-case-'+id,0)!==labs.cases[id]:read('a101-'+k+'-ok-'+id,0)!==1);
    const link=k+'.html'+(pending.length?'?'+(k==='cases'?'case':'task')+'='+pending[0]:'');
    for (const n of new Set([1,all.length])) {
      const title= k==='cases' ? n===1?'Первое расследование':'Все дела раскрыты' :
        k==='sql' ? n===1?'Первый запрос':'Мастер SQL' : n===1?'Длинный горизонт':'Мастер LTV';
      add(k+'-'+n,'practice',title,
        k==='cases' ? (n===1?'Пройдите один кейс от начала до конца.':'Закончите все кейсы практикума.') :
        (n===1?'Решите первое задание':'Решите все задания')+' в разделе '+prefix+' и вернитесь в учебник.',
        all.length-pending.length,n,link,n===1?icon:'cup',tone);
    }
  }
  const notes=read('a101-notes',[]);
  const flags={pin:knownList('a101-marks').size>0,note:Array.isArray(notes)&&notes.some(n=>n && own(files,n.id) && typeof n.text==='string' && n.text.trim())};
  // An existing browser preference is not evidence that another signed-in user opted in.
  try { flags.consent=!localStorage.getItem('a101-cloud-v1') && localStorage.getItem('a101-stats-choice-v1')==='on'; } catch { /* local access blocked */ }
  for(const [id,title,how,link,icon,tone] of features){
    add(id,'explore',title,how,Number(!!flags[id]||trigger===id),1,link,icon,tone);
  }
  // The sync client commits the session together with the account's own profile.
  // A pending signup (including its merge preview) still belongs to the guest.
  const account=read('a101-cloud-v1',null);
  add('signup','explore','Новосёл','Создайте аккаунт в разделе «Моё обучение». Если аккаунт уже есть, войдите в него.',
    account?.id && account.token ? 1 : 0,1,'personal.html?auth=signup','account','ml');
  for(const [i,n] of streakLevels.entries()){
    add('streak-'+n,'streak',n+(n===3?' дня подряд':' дней подряд'),
      'Каждый день отвечайте на вопрос, отмечайте пройденный урок или задание либо решайте шаг кейса. Достаточно одного действия.',
      s.best,n,file(next),'flame',['bi','de','ml','ai'][i],{number:n});
  }
  for (const [k,[title,list]] of Object.entries(chapters)){
    const [mod,num]=k.split('-');
    courseItem('chapter-'+k,'chapter',title,list,'Пройдите все уроки главы «'+title+'».',
      {mod,tone:mod,number:num,icon:chapterArt[mod]?.[Number(num)-1] || 'book'});
  }
  return items;
}

// Existing marks count on the first visit. Only a new action advances a streak.
function collect(trigger='', study=false, announce=false) {
  const s=loadState(), original=JSON.stringify(s), today=day();
  if (study) registerDay(s,today);
  const items=describe(s,trigger);
  const byId=new Map(items.map(b=>[b.id,b]));
  const won=new Set(s.won.filter(id=>byId.has(id) && (id!=='signup' || byId.get(id).now)));
  const fresh=[];
  for(const b of items){
    if (b.now===b.goal && !won.has(b.id)) { won.add(b.id);fresh.push(b); }
    b.earned=won.has(b.id);
    if (b.earned) b.now=b.goal;
  }
  s.won=[...won];
  const saved=JSON.stringify(s);
  let failed=false;
  if (saved!==original) {
    try {localStorage.setItem(key,saved);} catch {failed=true;}
    if(!failed)window.dispatchEvent(new Event('a101-progress-change'));
  }
  // Registration finishes with a reload, before the usual interaction listeners run.
  const notices=announce ? fresh : fresh.filter(b=>b.id==='signup');
  if (notices.length && !failed) celebrate(notices);
  const current=s.last>=today-1 ? s.chain : 0;
  return {items,won:s.won.map(id=>byId.get(id)),current,today:s.last>=today,best:s.best,failed};
}
let noticeTimer;
function celebrate(fresh) {
  const first=fresh[0];
  let box=document.getElementById('courseAward');
  if(!box){
    box=document.createElement('aside');
    box.id='courseAward';
    box.setAttribute('role','status');
    document.body.append(box);
  }
  const link='personal.html#badges/'+fresh.map(b=>b.id).join(',');
  box.innerHTML=`<a href="${esc(link)}">${medal(first)}<span><small>${fresh.length===1?'Новая награда':'Новых наград · '+fresh.length}</small><b>${esc(first.title)}</b></span></a>
    <button type="button" aria-label="Скрыть награду">×</button>`;
  box.querySelector('button').onclick=()=>box.remove();
  clearTimeout(noticeTimer);
  const dismiss=()=>{if(!box.matches(':focus-within,:hover'))box.remove();};
  noticeTimer=setTimeout(()=>{
    dismiss();
    box.onfocusout=box.onmouseleave=()=>setTimeout(dismiss,0);
  },5800);
}
window.CourseBadges={collect,medal,esc,groups,names,streakLevels};
function listen(){
  const award=(trigger='',study=false)=>collect(trigger,study,true);
  const screen=document.body.dataset.screen;
  // Do not infer completion from closing the survey invitation, or from a refusal.
  if(screen==='survey')window.addEventListener('a101-survey-sent',()=>award('survey'));
  window.addEventListener('a101-stats-allowed',()=>{
    try {if(localStorage.getItem('a101-stats-choice-v1')==='on')award('consent');} catch { /* storage blocked */ }
  });
  window.addEventListener('a101-journal',e=>{if(e.detail==='a101-notes')award();});
  // Terms open on keyboard focus, touch, or mouse hover. Ignore passing the pointer over a word.
  if(screen==='lesson'){
    const tip=document.getElementById('tip');
    let noted=false, timer;
    const term=()=>{if(!noted && tip && !tip.hidden){noted=true;award('term');}};
    window.addEventListener('focusin',e=>{if(e.target.matches?.('.term[data-g]'))term();});
    window.addEventListener('pointerover',e=>{
      if(noted || e.pointerType!=='mouse' || !e.target.closest?.('.term[data-g]'))return;
      clearTimeout(timer);
      timer=setTimeout(term,600);
    });
    window.addEventListener('pointerout',e=>{if(e.target.closest?.('.term[data-g]'))clearTimeout(timer);});
  }
  window.addEventListener('click',e=>{
    if(!e.target.closest)return;
    const el=q=>e.target.closest(q);
    if(el('[data-done][aria-pressed=true]') || el('.check .choice:disabled') ||
      (screen==='review' && el('button[data-choice]:disabled'))) award('',true);
    else if(el('[data-mark]')) award();
    else if(el('.station[data-unit]'))award('map');
    else if(el('.term[data-g]')) award('term');
    else if(el('.sc-speed button[data-sp]:not([data-sp="1"])'))award('replay');
  });
  window.addEventListener('change',e=>{
    if(e.target.matches?.('input[data-page]:checked,input[data-practice]:checked,#jn-task:checked')) award('',true);
  });
  window.addEventListener('submit',e=>{
    if(e.target.matches?.('form.case-answer') && document.querySelector('#feedback.correct')) award('',true);
  });
  window.addEventListener('storage',e=>{
    if(e.key==='a101-clear-browser-v1' || !e.key) document.getElementById('courseAward')?.remove();
    // Warpbook and the calculator record the result on a separate page.
    if(!e.isTrusted || e.newValue!=='1' || e.oldValue==='1' || !e.url)return;
    const path=new URL(e.url).pathname;
    const kind=path.startsWith('/warpbook/')?'sql':path.startsWith('/retention-calculator/')?'ltv':'';
    if(kind && labs[kind].some(id=>e.key==='a101-'+kind+'-ok-'+id))award('',true);
  });
  window.addEventListener('a101-local-cleared',()=>document.getElementById('courseAward')?.remove());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',listen,{once:true});
else listen();
