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
const steps = [["У входа","Управляющая пунктом видит, как посетитель занимает очередь в 18:02. В журнале этой отметки нет."],["У терминала","В 18:09 посетитель берёт талон. От прихода прошло семь минут."],["У окна","В 18:15 сотрудник начинает обслуживать посетителя. После талона прошло шесть минут."],["Заказ получен","В 18:18 посетитель уходит с заказом. У окна он провёл три минуты."],["Запись о талоне","Терминал сохраняет ticket_at. До выдачи талона журнал ничего не знает о посетителе."],["Закрытие визита","Журнал сохраняет closed_at. Момент начала обслуживания остаётся только в заметках управляющей."],["Девять минут","Вычтите 18:09 из 18:18. В журнале виден весь отрезок от талона до завершения выдачи."],["Две версии пути","На верхней шкале видны три отрезка. На нижней нет границы между ожиданием и обслуживанием."]].map(([title,body])=>({title,body:'<p>'+body+'</p>',dur:5200}));
const parts = ["Путь","Время","Запись","Итог"].map((name,i)=>({n:'0'+(i+1),name,s:[i*2,i*2+1]}));
function draw(k,f){
  const times=[0,7,13,16], marks=['18:02','18:09','18:15','18:18'];
  const x=m=>35+18*m;
  let art=label(12,26,'Наблюдение в зале',ink,18);
  art+=label(12,52,'Приход · талон · окно · выдача',muted,14);
  for(let i=0;i<3;i++){
    const from=x(times[i]),to=x(times[i+1]);
    const end=k>i+1?to:k===i+1?from+(to-from)*f:from;
    art+='<path d="M'+from+' 104H'+end+'" stroke="'+[muted,mint,gold][i]+'" stroke-width="12"/>';
    if(k>i)art+=label((from+to)/2,134,[7,6,3][i]+' мин',ink,14,'middle');
  }
  for(const [i,t] of times.entries()){
    if(i>k)continue;
    art+=label(x(t),83,marks[i],ink,14,'middle');
    art+='<circle cx="'+x(t)+'" cy="104" r="5" fill="#ffffff"/>';
  }
  art+=label(12,177,'Журнал выдачи',ink,18);
  art+='<path d="M35 226H323" stroke="#394a64" stroke-width="3" stroke-dasharray="4 5"/>';
  if(k>=4)art+=label(x(7),207,'18:09',mint,15,'middle');
  if(k>=5)art+=label(x(16),207,'18:18',mint,15,'middle');
  if(k>=6)art+='<path d="M161 226H'+(k===6?161+162*f:323)+'" stroke="'+mint+'" stroke-width="12"/>';
  if(k>=4)art+='<circle cx="161" cy="226" r="5" fill="#ffffff"/>';
  if(k>=5)art+='<circle cx="323" cy="226" r="5" fill="#ffffff"/>';
  if(k>=6)art+=label(242,256,'9 мин по талону',mint,15,'middle');
  const footer=['Вход в очередь','Талон получен','Начало обслуживания','Заказ выдан','Первая отметка','Вторая отметка','18:18 − 18:09','Начало обслуживания неизвестно'];
  return art+label(180,293,footer[k],gold,16,'middle');
}
function lab(box){
  const title='Начало обслуживания';
  box.innerHTML='<div class="block-hd"><span class="t">'+title+'<i>опыт</i></span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div>'
    +'<div class="tm2-work"><p class="hint">Передвиньте начало обслуживания. Время выдачи талона и заказа остаётся прежним.</p>'
    +'<label>Подход к окну <output></output><input type="range" min="9" max="18" step="1" value="15"></label>'
    +'<div class="tm2-track" aria-hidden="true"><span></span><span></span><span></span></div><div class="tm2-values"></div></div><div role="status" class="status"></div>';
  const input=box.querySelector('input'), output=box.querySelector('output'), values=box.querySelector('.tm2-values');
  const widths=box.querySelectorAll('.tm2-track span');
  function render(){
    const t=Number(input.value), times=[7,t-9,18-t];
    output.textContent='18:'+String(t).padStart(2,'0');
    input.setAttribute('aria-valuetext',output.textContent);
    times.forEach((v,i)=>{widths[i].style.width=100*v/16+'%';});
    values.innerHTML=['До талона','От талона до окна','У окна'].map((name,i)=>'<div>'+name+'<b>'+times[i]+' мин</b></div>').join('');
    box.querySelector('.status').textContent='В журнале по-прежнему 9 минут. Ожидание от прихода до окна — '+(t-2)+' мин.';
  }
  input.addEventListener('input',render);
  box.querySelector('[data-reset]').onclick=()=>{input.value='15';render();};
  render();
  return {describe:()=>title+' в '+output.textContent+'. '+values.innerText+' '+box.querySelector('.status').textContent};
}
function test(box){
  const options=[['wait','Ожидание в очереди'],['ticket','От талона до завершения выдачи'],['work','Работа у окна']];
  return widget(box,'Подпись столбца','Выберите, как назвать девять минут в таблице для руководителя сети.',()=>'',id=>{
    const why={wait:'В девять минут входит обслуживание. Время до талона журнал не показывает.',ticket:'Обе границы есть в журнале. Подпись не обещает разделить ожидание и обслуживание.',work:'Для времени работы у окна нужна отметка начала обслуживания.'};
    return [buttons(options,k=>k===id),id?(id==='ticket'?'Верно. ':'Проверьте границы. ')+why[id]:'Какие отметки есть в журнале?'];
  },(_,id)=>id);
}
window.PAGE = {
  id:'team-2-2',short:'TEAM-02',title:"С какого момента человек ждёт",
  where:'модуль «Аналитик в команде», тема 02 «От просьбы до согласованной задачи», урок 2.2',
  aiData:"Один учебный визит в «Речном». Марина отметила 18:02, 18:09, 18:15 и 18:18. В журнале есть только время талона и завершения.",
  scene:{parts,steps,themed:true,info:"Один визит",aiNote:"Один учебный визит в «Речном». Марина отметила 18:02, 18:09, 18:15 и 18:18. В журнале есть только время талона и завершения.",mount:sceneFrame(draw)},
  widgets:{lab,test},
  code:{demo:{"title":"Подпись и пояснение для читателя","badge":"Учебный пример","lang":"text","code":"Черновик. Ожидание, мин.\nНина. Когда началось обслуживание?\nВы. В журнале нет такой отметки. Есть время талона и завершения выдачи.","out":"Среднее время от талона до завершения выдачи, мин.\nВ расчёт входят завершённые визиты с обеими отметками. Час определяем по выдаче талона. Число незакрытых талонов показываем отдельно.","outLabel":"Исправленная подпись","outFormat":"text"}},
  questions:{
    q1: {"sec":"method","q":"Какой промежуток можно вычислить по двум полям журнала?","opts":[["До талона"],["От талона до выдачи",1],["От прихода до окна"]],"why":"Поля показывают выдачу талона и закрытие. Приход и начало обслуживания остались в заметках управляющей."},
    q2: {"sec":"check","q":"На верхней шкале управляющая видит три отрезка. Сколько времени прошло от прихода до окна?","opts":[["13 минут",1],["9 минут"],["6 минут"]],"why":"Сложите семь минут до талона и шесть минут после него. Девять минут включают обслуживание, а шесть — только ожидание после талона."},
    q3: {"sec":"check","q":"Обслуживание началось раньше, а время выдачи талона и заказа осталось прежним. Что изменится?","opts":[["Длительность визита по талону"],["Время до получения талона"],["Длительность обслуживания",1]],"why":"Сдвиг начала обслуживания меняет время у окна и ожидание после талона. В журнале обе отметки остались прежними."},
    q4: {"sec":"check","q":"Талон выдан в 18:52, заказ выдан в 19:16. В какой час попадут 24 минуты?","opts":[["18:00–19:00",1],["19:00–20:00"],["В оба часа"]],"why":"По выбранному правилу весь визит относится к часу талона. Группировка по завершению дала бы второй час. Деление по часам изменило бы смысл показателя.","lang":"text","code":"Час определяем по выдаче талона."},
    q5: {"sec":"check","q":"У талона нет closed_at. Как поступить при расчёте?","opts":[["Подставить ноль минут"],["Показать его отдельно",1],["Взять время проверки"]],"why":"Без завершения нельзя найти длительность. Ноль означает совпадение отметок, а время проверки подменяет момент выдачи. Сохраните запись для проверки."}
  },
  glossary:{
    t1: {"t":"Визит","en":"Visit","d":"Один эпизод посещения пункта. В учебной выписке каждому визиту соответствует отдельный номер."},
    t2: {"t":"Время по талону","en":"Ticket-to-completion time","d":"Промежуток от выдачи талона до завершения выдачи заказа. Включает ожидание после талона и обслуживание."},
    t3: {"t":"Среднее время по талону","en":"Mean ticket-to-completion time","d":"Сумма длительностей завершённых визитов с обеими отметками, делённая на число таких визитов."},
    t4: {"t":"Незакрытый талон","en":"Open ticket","d":"Запись о выдаче талона без отметки завершения на момент проверки. Причину отсутствия отметки нужно выяснить."}
  },
  materials:[["README.md","Как выполнить задание"],["practice.md","Условие и разбор"],["metric.md","Шаблон для записи"]],
  prompts:[["Проверить определение","Прочитайте мою подпись к показателю. Спросите, какие отметки задают его начало и конец, а затем проверьте, достаточно ли их в журнале."],["Проверить пропуск","Предложите два возможных объяснения незакрытого талона. Спросите, как отличить их по дополнительным сведениям."]]
};
})();
