(function () {
"use strict";
const mint='#63e8ce', gold='#ffbc76', faint='#34435c';
const txt=(x,y,label,cls='',anchor='start')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+label+'</text>';
const line=(x,y,x2,y2,c=faint,w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'" stroke-linecap="round"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const svg=(body,name)=>'<svg viewBox="0 0 370 388" role="img" aria-label="'+name+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const num=n=>String(+n.toFixed(2)).replace('.',',');
function canvas(root, api, draw){
  let last='';
  return {render(k,p){
    const t=api.reduced()?1:Math.min(1,p*2.7), f=Math.round(t*55),key=k+':'+f;
    if(last===key)return;
    last=key;
    draw(k,1-(1-f/55)**3);
  }};
}
function start(box,title,hint,body){
  box.innerHTML='<div class="block-hd"><span class="t"><i>Практикум</i>'+title+'</span><button class="btn ghost small" data-reset>Сбросить</button></div><div class="work"><p class="hint">'+hint+'</p>'+body+'<div class="outcome" role="status"></div></div>';
  return s=>box.querySelector(s);
}

function mount(root,api){
  const route='M51 235 L104 235 Q115 235 115 224 V171 Q115 161 125 161 H190 Q201 161 201 150 V116 Q201 105 212 105 H260 Q272 105 272 117 V144 Q272 156 284 156 H320';
  let blocks='';
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    const x=8+i*60,y=67+j*58;
    blocks+='<rect x="'+x+'" y="'+y+'" width="48" height="46" rx="6" fill="'+(['#192a42','#1b2c47','#142539'][(i+j*2)%3])+'"/>';
    for(let n=0;n<3;n++)blocks+='<rect x="'+(x+6+n*13)+'" y="'+(y+6)+'" width="9" height="'+(n%2?34:24)+'" rx="2" fill="#263951"/>';
  }
  root.innerHTML=svg(
    '<defs><clipPath id="city"><rect x="4" y="58" width="362" height="242" rx="19"/></clipPath><pattern id="park" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#255751" stroke-width="2"/></pattern></defs>'+
    txt(9,24,'ЗАКАЗ  № 417','tiny')+txt(9,47,'5 марта · 2 пакета','label')+
    '<g clip-path="url(#city)"><rect x="4" y="58" width="362" height="242" fill="#0f1b30"/>'+blocks+
    '<path d="M-5 75L85 75L85 137L23 155L-5 140Z M247 232L326 200L378 211V304H247Z" fill="#173537"/><path d="M-5 75L85 75L85 137L23 155L-5 140Z M247 232L326 200L378 211V304H247Z" fill="url(#park)"/>'+
    '<path d="M114 43C179 93 131 166 171 216S160 318 264 340" stroke="#173951" stroke-width="32" fill="none"/><path d="M114 43C179 93 131 166 171 216S160 318 264 340" stroke="#235473" stroke-width="14" fill="none"/>'+
    '<path d="M0 286L146 246L356 195M63 47L365 230" fill="none" stroke="#0f1b30" stroke-width="13"/>'+
    '<path d="'+route+'" fill="none" stroke="#30455b" stroke-width="16" stroke-linejoin="round"/>'+
    '<path id="track" d="'+route+'" stroke="'+mint+'" stroke-width="3.5" stroke-dasharray="4 5" stroke-linecap="round" fill="none"/>'+
    '<path id="rode" d="'+route+'" stroke="'+gold+'" stroke-width="5" stroke-linecap="round" fill="none"/>'+
    '<g transform="translate(33,183)" stroke="#d7f0ff" stroke-width="2" fill="#213047"><rect x="4" y="12" width="29" height="24" rx="3"/><path d="M0 15L5 3H32L37 15Z" fill="#258d85"/><path d="M15 36V23H23V36 M10 15L12 3 M24 15L22 3"/></g>'+
    '<g transform="translate(302,103)" stroke="#e1efff" stroke-width="2.4" fill="#1e3453"><path d="M2 17L18 3L35 17V38H2Z"/><path d="M-2 20L18 2L39 20" fill="none"/><path d="M14 38V24H23V38" fill="#52bfaf"/></g>'+
    '<rect x="14" y="252" width="95" height="30" fill="#0a1525" rx="10"/>'+txt(61,273,'Магазин','label','middle')+
    '<rect x="289" y="171" width="64" height="29" fill="#0a1525" rx="10"/>'+txt(321,191,'Дом','label','middle')+
    '<g id="traveller"><circle r="16" fill="#ffc177" opacity=".19"/><circle r="9" fill="#182337" stroke="'+gold+'" stroke-width="3"/><circle r="4" fill="'+gold+'"/></g>'+
    '<g id="news"></g></g><g id="clock"></g><g id="progress"></g>', 'Маршрут заказа от магазина до дома и время поступления дорожной сводки');
  const get=id=>root.querySelector('#'+id), road=get('track'), len=road.getTotalLength(), pos=[0,0,0,.04,.12,.84,1,1];
  const info=['Пакеты выданы курьеру','План пути · 4,8 км','Замер в 18:06 · ждём сводку','Сводка получена · 7 баллов','По навигатору · 600 м','Курьер ещё едет','По треку · 5,3 км','В пути 46 минут · на 8 дольше'];
  const mins=[10,10,10,12,15,48,56,57];
  let prev=-1;
  return canvas(root,api,(k,p)=>{
    const from=pos[Math.max(0,k-1)],f=from+(pos[k]-from)*p,pt=road.getPointAtLength(f*len);
    get('traveller').setAttribute('transform','translate('+pt.x+','+pt.y+')');
    get('rode').setAttribute('stroke-dasharray',(f*len)+' '+(len+2));
    if(k===prev)return;
    prev=k;
    get('clock').innerHTML=txt(359,39,'18:'+mins[k],'big hi','end');
    get('news').innerHTML=(k===2||k===3)?'<rect x="184" y="230" width="170" height="51" rx="10" class="paper"/>'+txt(269,250,'СВОДКА  18:06','tiny','middle')+txt(269,271,k===2?'В пути':'Доступна',k===2?'lo':'hi','middle'):'';
    const end=19+(mins[k]-10)/47*332;
    get('progress').innerHTML=txt(185,328,info[k],k>4?'label lo':'label','middle')+line(19,351,351,351,faint,4)+line(19,351,end,351,mint,4)+dot(end,351,6,mint)+line(287,344,287,359,gold,2)+txt(12,377,'18:10','tiny')+txt(287,377,'18:48','tiny lo','middle')+txt(360,377,'18:57','tiny','end');
  });
}
function lab(box){
  const fields=[['Путь по плану','4,8 км','18:07','18:08','Маршрут рассчитан до выдачи.'],['Пакеты','2 шт.','18:09','18:10','Касса успела записать число пакетов до вызова модели.'],['Пробки','7 баллов','18:06','18:12','Замер появился у магазина через шесть минут.'],['Путь по GPS','600 м','18:14','18:15','Первая отметка навигатора доступна к пересчёту.'],['Полный трек','5,3 км','18:56','18:57','До вручения полная длина пути неизвестна.']];
  const $=start(box,'Что успело прийти','Выберите время прогноза и отметьте все сведения, которые приложение уже могло прочитать. События с той же отметкой времени поступили до расчёта.',
  '<div class="tools">'+['18:10','18:15'].map(t=>'<button class="btn ghost small" data-time="'+t+'">'+t+'</button>').join('')+'</div><div class="scan key"><span>Сведение</span><span>Замер</span><span>В базе</span></div>'+
  fields.map(([n,v,e,a],i)=>'<label class="scan"><span><input type="checkbox" value="'+i+'"><span>'+n+'<small>'+v+'</small></span></span><time>'+e+'</time><time>'+a+'</time></label><div class="reason" hidden></div>').join('')+
  '<button class="btn accent small taskbtn" data-check>Проверить выбор</button>');
  let at='18:10';
  const inputs=[...box.querySelectorAll('input')], out=$('.outcome');
  function show(checked){
    let errors=0;
    for(const [i,el] of inputs.entries()){
      const ok=el.checked===(fields[i][3]<=at), row=el.closest('label'),msg=row.nextElementSibling;
      if(!ok)errors++;
      row.dataset.ok=checked?String(ok):'';
      msg.hidden=!checked||ok;
      msg.textContent=(el.checked?'Лишнее поле. ':'Пропущено поле. ')+fields[i][4];
    }
    out.className='outcome'+(!checked?'':errors?' warn':' good');
    out.textContent=checked?(errors?'Проверьте строки с пояснениями. Верных решений — '+(5-errors)+' из 5.':at==='18:10'?'Оба поля доступны. Попробуйте пересчитать прогноз в 18:15.':'Верно. К пересчёту доступны четыре поля. Прогнозируем остаток поездки.'):'На '+at+' отмечено полей — '+inputs.filter(el=>el.checked).length+' из 5.';
    box.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.time===at)));
  }
  box.addEventListener('change',()=>show(false));
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-time')) at=b.dataset.time;
    if(b.hasAttribute('data-reset')){at='18:10';inputs.forEach(el=>el.checked=false);}
    show(b.hasAttribute('data-check'));
  });
  show(false);
  return {describe:()=>at+'. Выбрано: '+inputs.filter(e=>e.checked).map(e=>fields[e.value][0]).join(', ')+'. '+out.textContent};
}

window.PAGE = {
  id: "ml-1-1",
  short: "ML-01",
  title: "Что известно к моменту прогноза",
  where: "модуль ML, тема 01 «Первый прогноз доставки», урок 1.1",
  aiData: "В 18:10 курьер забрал заказ № 417. На тестовом экране диспетчера появилось «Осталось 38 минут». На следующий день вы открываете таблицу заказов. В ней уже есть весь маршрут курьера и точное время вручения. Как восстановить картину, которую приложение видело в 18:10?",
  code: {
  "demo1": {
    "title": "От выдачи до вручения",
    "lang": "python",
    "code": "from datetime import datetime\n\nstart = datetime.fromisoformat(\"2026-03-05T18:10\")\nfinish = datetime.fromisoformat(\"2026-03-05T18:56\")\nminutes = (finish - start).total_seconds() / 60\nprint(\"В пути, мин:\", minutes)\nprint(\"Дольше 40 минут:\", minutes > 40)\nprint(\"После 18:15 осталось, мин:\", minutes - 5)",
    "badge": "Python 3.11",
    "note": "Время в одном часовом поясе. При переходе через полночь нужна дата следующего дня.",
    "out": "В пути, мин: 46.0\nДольше 40 минут: True\nПосле 18:15 осталось, мин: 41.0"
  },
  "demo2": {
    "title": "Что увидит приложение",
    "lang": "python",
    "code": "fields = [\n    (\"route_km\", \"18:08\"), (\"parcels\", \"18:10\"),\n    (\"traffic\", \"18:12\"), (\"gps_km\", \"18:15\"),\n    (\"actual_km\", \"18:57\"),\n]\nfor at in (\"18:10\", \"18:15\"):\n    known = [name for name, ready in fields if ready <= at]\n    print(at, *known)",
    "badge": "Python 3.11",
    "note": "Здесь у каждого поля ровно одна запись. Все часы относятся к одному дню, строки записаны в формате ЧЧ:ММ.",
    "out": "18:10 route_km parcels\n18:15 route_km parcels traffic gps_km"
  }
},
  materials: [
  [
    "events.csv",
    "Когда сведения о заказе № 417 стали доступны"
  ],
  [
    "next.csv",
    "Новый заказ для самостоятельного отбора полей"
  ],
  [
    "example1.py",
    "От выдачи до вручения"
  ],
  [
    "example2.py",
    "Что увидит приложение"
  ],
  [
    "practice.md",
    "Задание на новых данных"
  ],
  [
    "solution.py",
    "Решение с пояснением"
  ],
  [
    "ml-1-1-prediction-time.md",
    "Текст урока в Markdown"
  ]
],
  glossary: {
  "model": {
    "t": "Модель",
    "en": "model",
    "d": "Правило, которое по входным данным выдаёт прогноз. Например, по длине пути выбирает одно из двух значений времени."
  },
  "target": {
    "t": "Целевая переменная",
    "en": "target",
    "d": "Величина, для которой нужен прогноз. У завершённой поездки её можно вычислить по времени отправки и вручения."
  },
  "feature": {
    "t": "Признак",
    "en": "feature",
    "d": "Свойство объекта, которое можно передать модели при расчёте. Пример — длина маршрута по плану."
  },
  "reg": {
    "t": "Регрессия",
    "en": "regression",
    "d": "Задача прогноза численного значения, например времени доставки в минутах."
  },
  "cls": {
    "t": "Классификация",
    "en": "classification",
    "d": "Задача определения класса объекта. Доставка дольше 40 минут и доставка за 40 минут или быстрее образуют два класса."
  },
  "sup": {
    "t": "Обучение с учителем",
    "en": "supervised learning",
    "d": "По примерам с известными ответами программа подбирает правило для новых наблюдений."
  },
  "leak": {
    "t": "Утечка данных",
    "en": "data leakage",
    "d": "Использование информации, недоступной в условиях реального прогноза или независимой оценки. Результат проверки тогда может оказаться завышенным."
  }
},
  prompts: [
  [
    "Поиск утечки",
    "Предложи мне пять полей для прогноза в 18:10. Для каждого укажи время события и поступления. Подожди моего выбора, затем проверь его."
  ],
  [
    "Смена задачи",
    "Перенеси момент запроса с выдачи пакета на оформление заказа. Спроси, как изменятся целевая переменная и доступность маршрута."
  ]
],
  scene: {parts: [{"n": "01", "name": "Отправка", "s": [0, 1]}, {"n": "02", "name": "Сводка", "s": [2, 3]}, {"n": "03", "name": "В пути", "s": [4, 5]}, {"n": "04", "name": "Вручение", "s": [6, 7]}],
    steps: [
  {
    "title": "Что показать в 18:10",
    "body": "<p>Курьер получил два пакета. Покупатель смотрит на&nbsp;экран. Отсчёт начинается сейчас, хотя заказ оформили ещё в&nbsp;17:52.</p>",
    "dur": 6000
  },
  {
    "title": "До дома 4,8 км",
    "body": "<p>За&nbsp;две минуты до&nbsp;отправки магазин получил маршрут. Его длину уже можно передать модели. Прогноз на&nbsp;тестовом экране&nbsp;— 38&nbsp;минут, до&nbsp;18:48.</p>",
    "dur": 6528
  },
  {
    "title": "Когда измерили пробки",
    "body": "<p>В&nbsp;18:06 навигатор оценил пробки в&nbsp;семь баллов. Сводка ещё в&nbsp;пути. Если заглянуть только в&nbsp;историю замеров, легко решить, что эти сведения уже есть в&nbsp;приложении.</p>",
    "dur": 6960
  },
  {
    "title": "Сводка пришла в 18:12",
    "body": "<p>Первый прогноз уже записан. Дорожную сводку можно сохранить для&nbsp;следующего расчёта. Исправлять прошлые входные данные задним числом нельзя.</p>",
    "dur": 6672
  },
  {
    "title": "Первые 600 метров",
    "body": "<p>К&nbsp;18:15 магазин получил отметку навигатора. Теперь можно пересчитать остаток пути. Покупатель уже прождал пять минут после отправки.</p>",
    "dur": 6336
  },
  {
    "title": "Обещанное время истекло",
    "body": "<p>На&nbsp;часах 18:48. Отведённые на&nbsp;поездку 38&nbsp;минут прошли. Курьер ещё в&nbsp;дороге. Точной продолжительности по-прежнему никто не&nbsp;знает.</p>",
    "dur": 6144
  },
  {
    "title": "Пакеты у покупателя",
    "body": "<p>Вручение в&nbsp;18:56. От&nbsp;выдачи прошло 46&nbsp;минут. Фактический маршрут составил 5,3&nbsp;км. Он оказался на&nbsp;полкилометра длиннее намеченного.</p>",
    "dur": 6240
  },
  {
    "title": "Запись пришла минутой позже",
    "body": "<p>Магазин узнал о&nbsp;вручении в&nbsp;18:57. Сама поездка заняла 46&nbsp;минут, на&nbsp;восемь минут дольше прогноза. Задержку сообщения в&nbsp;эти 46&nbsp;минут не&nbsp;включаем.</p>",
    "dur": 7296
  }
],
    aiNote: "На карте курьер движется от магазина к дому. Время замера пробок расходится со временем получения сообщения.", mount },
  widgets: {lab},
  questions: {
    q1: {"sec": "method", "q": "Прогноз показали в 18:10. Какие сведения уже собрали к этому моменту, но приложение ещё не успело получить?", "opts": [["Маршрут рассчитали в 18:07 и получили в 18:08"], ["Пробки измерили в 18:06, а сводка пришла в 18:12", 1], ["Число пакетов записали до расчёта в 18:10"]], "why": "У дорожной сводки ранняя отметка замера и поздняя отметка получения. План пути и число пакетов приложение успело прочитать."},
    q2: {"sec": "check", "q": "Заказ № 417 оформили в 17:52, передали курьеру в 18:10 и вручили в 18:56. Отчёт пришёл в 18:57. Сколько минут заняла поездка?", "opts": [["64 минуты"], ["47 минут"], ["46 минут", 1]], "why": "Считаем от выдачи в 18:10 до вручения в 18:56. С оформления прошло 64 минуты. Ещё минута до получения сообщения к поездке не относится."},
    q3: {"sec": "check", "q": "В 18:15 приложение получило первую отметку курьера. Какие данные о пути уже можно использовать для пересчёта прогноза?", "opts": [["План на 4,8 км и пройденные 600 м", 1], ["План на 4,8 км и итоговый путь в 5,3 км"], ["Только пройденные 600 м"]], "why": "План пришёл ещё до старта, а в 18:15 появилась первая отметка. Полный трек становится известен после вручения."},
    q4: {"sec": "check", "q": "Что выведет код для поездки ровно в 40 минут?", "opts": [["True, порог уже достигнут"], ["False, порог не превышен", 1], ["40, исходное число минут"]], "why": "Знак > означает «строго больше». Выражение 40 > 40 даёт False. Для проверки «40 минут или больше» нужен знак >=.", "code": "minutes = 40\nprint(minutes > 40)", "lang": "python"},
    q5: {"sec": "check", "q": "В архиве есть поездка на 31 минуту. Какое значение записать при обучении модели, которая прогнозирует остаток времени через 12 минут после старта?", "opts": [["31 минута"], ["43 минуты"], ["19 минут", 1]], "why": "Уже прошедшие 12 минут вычитаем из 31. Число 31 описывает всю поездку. При сложении мы бы дважды учли начало пути."},
    q6: {"sec": "check", "q": "Диспетчер оценивает длительность поездок с выездом между 19:30 и 20:00. В выборку попали только вручённые к 20:00 заказы. Чем это грозит?", "opts": [["В выборке окажется больше коротких поездок, чем положено", 1], ["Долгие поездки получат больший вес"], ["Доля долгих поездок останется прежней"]], "why": "Для длинной поездки шанс завершиться до среза меньше. Список нужно сверить с отправлениями и дождаться исходов. Время в пути у незавершённого заказа пока неизвестно."}
  }
};
})();
