(() => {
'use strict';
function widget(box, title, hint, init, draw, change) {
  box.innerHTML = '<div class="block-hd"><span class="t">'+title+'<i>опыт</i></span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div>'
    + '<div class="tm2-work"><p class="hint">'+hint+'</p><div class="tm2-body"></div></div><div class="status" role="status" aria-live="polite"></div>';
  const content = box.querySelector('.tm2-body'), status = box.querySelector('.status');
  let state = init();
  function render(key) {
    const [body, answer] = draw(state);
    content.innerHTML = body;
    status.textContent = answer;
    if (key) content.querySelector('[data-choice="'+key+'"]')?.focus({preventScroll:true});
  }
  box.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-reset')) {state = init(); render(); return;}
    const choice = button.dataset.choice;
    if (choice === undefined) return;
    state = change(state, choice);
    render(choice);
  });
  render();
  return {describe:()=>[title, ...Array.from(content.querySelectorAll('[aria-pressed=true]'),b=>b.textContent),status.textContent].join('. ')};
}
function buttons(options, active) {
  return '<div class="tm2-options">'+options.map(([id,text])=>'<button type="button" data-choice="'+id+'" aria-pressed="'+active(id)+'">'+text+'</button>').join('')+'</div>';
}
function sceneFrame(draw) {
  return (root,api)=>{
    root.classList.add('tm2-sc');
    let last = '';
    return {render(k,p) {
      const f=api.reduced()?1:Math.min(1,Math.round(p*20)/10);
      const token=k+':'+f;
      if(token===last)return;
      last=token;
      root.innerHTML='<svg role="img" aria-label="'+steps[k].title+'. '+steps[k].body.replace(/<[^>]+>/g,'')+'" viewBox="0 0 360 310">'+draw(k,f)+'</svg>';
    }};
  };
}
const mint='#7fe7cc', gold='#ffc177', ink='#f2f6ff', muted='#b8c6df';
const label=(x,y,text,color=ink,size=15,align='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'">'+text+'</text>';
const rect=(x,y,w,h,fill,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="'+fill+'" stroke="'+stroke+'"/>';
const steps = [["Пять минут","Олег показывает пример отчёта. Вы пока не знаете, какой выбор он собирается сделать."],["Первая минута","Вы спрашиваете, что будет после просмотра таблицы. Олег хочет понять, в какой час добавить сотрудника."],["Какие есть варианты","За вторую минуту вы выясняете, что сотрудника можно пригласить на час или на всю смену."],["Цена ошибки","Олег объясняет, что неверный выбор часа обойдётся в лишние расходы, а очередь останется."],["Время для чтения","Вы спрашиваете, когда показать вывод. Олег просит записку к девяти, за час до встречи."],["Что есть в журнале","За оставшееся время вы уточняете, что сможете сравнить время по талону, а не скорость сотрудников."],["Сверьте договорённость","Вы повторяете вслух варианты и срок. Олег добавляет, что при нехватке данных можно оставить всё как есть."],["После разговора","Запишите решение, возможные действия, срок и открытый вопрос. Теперь можно обсуждать расчёт с Ниной."]].map(([title,body])=>({title,body:'<p>'+body+'</p>',dur:5200}));
const parts = ["Запрос","Выбор","Риск","Ответ"].map((name,i)=>({n:'0'+(i+1),name,s:[i*2,i*2+1]}));
const turns = [
  ['Макет на телефоне','Что решит Олег?'],
  ['Дополнительный час','Когда нужен человек?'],
  ['Два варианта','Час или весь вечер'],
  ['Цена ошибки','Расходы и очередь'],
  ['Срок записки','Пятница · 09:00'],
  ['Граница журнала','Талон → выдача'],
  ['Ещё один вариант','Оставить как есть'],
  ['Договорённость','Вывод до встречи']
];
function draw(k,f){
  const elapsed=[0,1,2,3,4,5,5,5][k];
  const clock=elapsed===0?0:k>=5?5:elapsed-1+f;
  const cx=180,cy=96,angle=clock/5*2*Math.PI;
  let art=rect(9,8,342,294,'#142339','#304660');
  art+='<circle cx="180" cy="96" r="67" fill="#0c182b" stroke="#354860" stroke-width="9"/>';
  art+='<circle cx="180" cy="96" r="67" fill="none" stroke="'+mint+'" stroke-width="9" stroke-dasharray="'+(clock*84.2)+' 422" transform="rotate(-90 180 96)"/>';
  art+='<circle cx="'+(cx+67*Math.sin(angle))+'" cy="'+(cy-67*Math.cos(angle))+'" r="5" fill="'+gold+'"/>';
  art+=label(180,93,String(5-elapsed)+':00',ink,29,'middle')+label(180,118,'осталось',muted,14,'middle');
  for(let i=0;i<5;i++) art+=rect(40+i*58,184,48,7,i<elapsed?mint:'#334863');
  art+=label(180,226,turns[k][0],ink,19,'middle')+label(180,254,turns[k][1],gold,17,'middle');
  art+=label(180,284,k<5?'Разговор с Олегом':'Запись для команды',muted,14,'middle');
  return art;
}
const interview=[
  ['Какое решение предстоит?','Выбрать час для дополнительного сотрудника.'],
  ['Какие варианты есть?','Позвать на час, на весь вечер или оставить смену как есть.'],
  ['Когда нужен вывод?','В пятницу к 09:00, за час до встречи.'],
  ['Что будет при ошибке?','Лишние расходы, а очередь в другой час останется.'],
  ['Каким цветом выделить час?','Лучше синим. Что именно выделять, пока неясно.']
];
function lab(box) {
  return widget(box,'Три вопроса','Выберите три вопроса. Сравните, что узнали и что осталось открытым.',()=>[],chosen=>{
    const opts=interview.map(([q],i)=>[String(i),q]);
    const answered=chosen.map(i=>'<li>'+interview[i][1]+'</li>').join('');
    const gaps=['решение','варианты','срок','цена ошибки'].filter((_,i)=>!chosen.includes(String(i)));
    const note=chosen.length===3?'Осталось уточнить: '+gaps.join(', ')+'.':'Осталось вопросов: '+(3-chosen.length)+'.';
    return [buttons(opts,id=>chosen.includes(id))+'<div class="tm2-card"><strong>Ответы Олега</strong><ol>'+answered+'</ol></div>',note];
  },(chosen,id)=>chosen.includes(id)?chosen.filter(i=>i!==id):chosen.length<3?[...chosen,id]:chosen);
}
function test(box) {
  const options=[['staff','Усилить смену'],['terminal','Добавить терминал']];
  const evidence=[['time','Время по талону и расписание'],['line','Очередь до талона и простои терминала'],['rank','Фамилии и рейтинг сотрудников']];
  return widget(box,'Два разных решения','Выберите задачу Олега, затем сведения для проверки.',()=>({goal:'staff',data:''}),s=>{
    const correct=s.goal==='staff'?'time':'line';
    const reason=s.goal==='staff'?'Сравните часы по длительности визитов и числу работающих у стойки.':'Попросите Марину понаблюдать за очередью до талона. Уточните у Ильи, когда терминал простаивал.';
    const note=!s.data?'Какие сведения помогут выбрать действие?':(s.data===correct?'Верно. ':'Проверьте выбор. ')+reason;
    return [buttons(options,id=>id===s.goal)+buttons(evidence,id=>id===s.data),note];
  },(s,id)=>options.some(([k])=>k===id)?{goal:id,data:''}:{...s,data:id});
}
window.PAGE = {
  id:'team-2-1',short:'TEAM-02',title:"Пять минут с заказчиком",
  where:'модуль «Аналитик в команде», тема 02 «От просьбы до согласованной задачи», урок 2.1',
  aiData:"Во вторник Олег уточняет задачу по пункту «Речной». В пятницу в 10:00 он решит, нужно ли усиливать смену. Записка нужна к 09:00.",
  scene:{parts,steps,themed:true,info:"Пять минут",aiNote:"Во вторник Олег уточняет задачу по пункту «Речной». В пятницу в 10:00 он решит, нужно ли усиливать смену. Записка нужна к 09:00.",mount:sceneFrame(draw)},
  widgets:{lab,test},
  code:{demo:{"title":"Последняя реплика перед встречей","badge":"Учебный пример","lang":"text","code":"Вы. В пятницу в десять вы решите, добавлять ли человека на вечер. Можно позвать его на час или на всю смену. К девяти я пришлю сравнение часов. Как вы поступите, если явного отличия не будет?","out":"Олег. Оставим смену как есть. Если цифры укажут на один час, обсудим его с Мариной.","outLabel":"Ответ Олега","outFormat":"text"}},
  questions:{
    q1: {"sec":"method","q":"Олег просит показать продажи по часам. Как узнать, для чего ему нужны цифры?","opts":[["Что решите по отчёту?",1],["Какие часы взять для графика?"],["Где хранится текущий отчёт?"]],"why":"Первый вопрос касается действия после просмотра. Время на графике и место хранения пригодятся, когда будет ясна цель."},
    q2: {"sec":"check","q":"На третьей минуте Олег объяснил последствия ошибки. Что вы уже знаете?","opts":[["Какой час стоит усилить"],["Чем рискует магазин",1],["Сколько минут ждал посетитель"]],"why":"Вы узнали, что неверный выбор часа оставит очередь и потребует лишних расходов. Пока нет данных ни о конкретном часе, ни о времени ожидания."},
    q3: {"sec":"check","q":"Вместо человека Олег думает о втором терминале. Что выяснить у Марины?","opts":[["Кто работал у окна вечером в тот день"],["Сколько заняла выдача каждого заказа"],["Когда выросла очередь у терминала",1]],"why":"Для решения о терминале нужно увидеть нагрузку до получения талона. Расписание у окна и время выдачи заказа описывают другой участок пути."},
    q4: {"sec":"check","q":"Какой срок вы предложили в этой реплике?","opts":[["Передать результат к 09:00",1],["Утвердить смену в пятницу в 09:00"],["Начать расчёт в пятницу в 09:00"]],"why":"Вы обещали передать сравнение к девяти. Решение принимает Олег в десять. Начать расчёт нужно раньше передачи.","lang":"text","code":"К девяти я пришлю сравнение часов."},
    q5: {"sec":"check","q":"Олег говорит, что можно оставить смену как есть. Как поступить?","opts":[["Выбрать самый долгий час заранее"],["Записать этот вариант",1],["Закрыть задачу без расчёта"]],"why":"Новый вариант нужно записать, чтобы не навязывать изменение при слабых данных. Анализ по-прежнему нужен, а час выбирают после проверки."}
  },
  glossary:{
    t1: {"t":"Решение","en":"Decision","d":"Выбор действия, который предстоит сделать адресату. Здесь Олег выбирает, как изменить состав вечерней смены."},
    t2: {"t":"Открытый вопрос","en":"Open question","d":"Вопрос, на который собеседник отвечает своими словами. Он позволяет услышать варианты, о которых вы ещё не подумали."},
    t3: {"t":"Цена ошибки","en":"Cost of error","d":"Последствия неверного решения. Они могут выражаться в деньгах, потраченном времени или неудобстве для посетителей."}
  },
  materials:[["README.md","Как выполнить задание"],["practice.md","Условие и разбор"],["questions.md","Шаблон для записи"]],
  prompts:[["Отрепетировать разговор","Сыграйте Олега. Отвечайте одной репликой за раз. Я задам три вопроса, а затем перескажу договорённость."],["Проверить ответ","Проверьте мой ответ закупкам. Можно ли понять, что решает коллега, какие есть варианты, когда нужен ответ и что ещё уточнить?"]]
};
})();
