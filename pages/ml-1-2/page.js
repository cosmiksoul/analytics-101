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

const near=[18,20,22,24,26],far=[32,34,38,42,60];
function mount(root,api){
  const values=near.concat(far), x=v=>36+(v-15)*6.45;
  const seg=(k,n)=>k===0?null:k===1?25:k>=5&&n<5?22:k>=6&&n>=5?38:29;
  const axis=[20,30,40,50,60].map(v=>line(x(v),75,x(v),331,'#21314b',1,'3 6')+txt(x(v),354,v,'tiny','middle')).join('');
  root.innerHTML=svg(axis+'<g id="rows"></g><g id="forecast"></g><g id="caption"></g>'+txt(365,354,'мин','tiny','end'),'Длительности десяти поездок и абсолютные отклонения от прогноза в минутах');
  const get=id=>root.querySelector('#'+id);
  let prev=-1;
  return canvas(root,api,(k,p)=>{
    const sep=k>=4;
    let rows='';
    const shift=k===4?p:sep?1:0;
    for(const [i,v] of values.entries()){
      const a=seg(Math.max(k-1,0),i)??v,b=seg(k,i)??v,target=a+(b-a)*p;
      const y=87+i*25+(i<5?-6:9)*shift,c=sep&&i>=5?gold:mint;
      rows+=(k?line(x(v),y,x(target),y,c,3):'')+dot(x(v),y,6,c)+txt(x(v)+(v<=b?-13:12),y+5,v,'ml-num',v<=b?'end':'start');
    }
    get('rows').innerHTML=rows;
    if(prev===k)return; prev=k;
    const mark=(v,y,h,c)=>line(x(v),y,x(v),y+h,c,2,'4 4')+dot(x(v),y,4,c);
    get('forecast').innerHTML=!k?'':sep?mark(seg(k,0),69,123,mint)+mark(seg(k,6),214,115,gold)+line(16,202,353,202,faint,1,'4 5')+txt(351,95,'< 3 км','hi label','end')+txt(10,239,'от 3 км','lo label'):mark(seg(k,1),72,254,'#e0e9fa');
    const total=values.reduce((s,v,i)=>s+Math.abs(v-seg(k,i)),0);
    const head=['ВРЕМЯ В ПУТИ','ПРОГНОЗ','ПРОГНОЗ','МЕДИАНА','ДЛЯ ВСЕХ','БЛИЖЕ 3 КМ','ДВА ПРОГНОЗА','ЗАКАЗ № 417'][k];
    const main=['10 рейсов','25 мин','29 мин','29 мин','29 мин','22 мин','22 и 38','38 мин'][k];
    const lower=['Слева быстрее · справа дольше','Каждый отрезок — один промах','Слева и справа по пять рейсов','(26 + 32) ÷ 2 = 29','Сначала разделим поездки','У дальних адресов пока 29 минут','12 + 36 = 48 минут ошибки','4,8 км · берём дальнюю группу'][k];
    get('caption').innerHTML=txt(13,20,head,'tiny')+txt(12,53,main,'big hi')+txt(357,20,k?'СРЕДНЯЯ ОШИБКА':'ДИАПАЗОН','tiny','end')+txt(357,52,k?num(total/10)+' мин':'18–60 мин','ml-num','end')+txt(185,381,lower,'label','middle');
  });
}
function lab(box){
  const $=start(box,'Где промах меньше','Найдите самый низкий участок линии. Вдоль нижней оси меняется прогноз в минутах. Высота точки показывает сумму промахов. Проверьте себя на пяти дальних адресах, затем на всех поездках.',
    '<div class="tools"><button class="btn ghost small" data-all="0">Дальние</button><button class="btn ghost small" data-all="1">Все рейсы</button></div>'+
    '<label class="delay"><input type="checkbox" data-delay> Удлинить рейс с 60 до 90 минут</label>'+
    '<div class="ml-scale"></div><label class="ml-flex">Ваш прогноз <output class="guess"></output></label>'+
    '<input aria-label="Прогноз в минутах" type="range" min="15" max="60" step="1" value="32">'+
    '<div class="ml-flex key"><span>15 мин</span><span>60 мин</span></div>'+
    '<div class="tools"><button class="btn ghost small" data-mode="med">Медиана</button><button class="btn ghost small" data-mode="mean">Среднее</button></div>'+
    '<div class="losslist"></div>');
  const slider=$('input[type=range]'), out=$('.outcome');
  let all=false,mode='manual',g=32;
  function show(){
    const a=all?[...near,...far]:[...far]; if($('[data-delay]').checked)a[a.length-1]=90;
    const mean=a.reduce((s,v)=>s+v,0)/a.length,med=all?29:38;
    if(mode!=='manual')g=mode==='mean'?mean:med;
    const loss=t=>a.reduce((s,v)=>s+Math.abs(v-t),0),error=loss(g),extra=error-loss(med),min=extra<1e-6;
    slider.value=String(g); slider.setAttribute('aria-valuetext',num(g)+' мин');
    $('.guess').textContent=num(g)+' мин';
    box.querySelectorAll('[data-all]').forEach(b=>b.setAttribute('aria-pressed',String(!!Number(b.dataset.all)===all)));
    box.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    const vals=Array.from({length:46},(_,i)=>i+15),max=Math.max(loss(15),loss(60)),x=v=>16+(v-15)*6,y=v=>104-83*(loss(v)-loss(med))/(max-loss(med));
    $('.ml-scale').innerHTML='<svg viewBox="0 0 302 134" role="img" aria-label="Сумма ошибок в зависимости от прогноза. Чем ниже, тем лучше.">'+
      '<path d="M16 104H286" stroke="var(--line-2)"/><polyline points="'+vals.map(v=>x(v)+','+y(v)).join(' ')+'" fill="none" stroke="var(--accent)" stroke-width="2.7"/>'+
      line(x(g),y(g),x(g),105,'var(--c2)',1.5,'3 4')+dot(x(g),y(g),5,'var(--c2)')+[15,30,45,60].map(v=>txt(x(v),125,v,'','middle')).join('')+'</svg>';
    $('.losslist').innerHTML='<span>Абсолютные ошибки по рейсам, мин</span><div>'+a.map(v=>'<span title="Поездка '+v+' мин">'+num(Math.abs(v-g))+'</span>').join('')+'</div>';
    out.className='outcome'+(min?' good':'');
    out.textContent='Сумма '+num(error)+' мин. MAE '+num(error/a.length)+' мин. '+(min?(all?'Минимум. Попробуйте соседнюю минуту. На отрезке от 26 до 32 сумма та же.':'Минимум найден. Две поездки короче, две длиннее, одна заняла ровно 38 минут.'):'Можно сократить сумму ещё на '+num(extra)+' мин. Попробуйте сдвинуть отметку.');
  }
  slider.step='0.1';
  slider.oninput=()=>{mode='manual';g=Number(slider.value);show()};
  $('[data-delay]').onchange=show;
  box.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-mode'))mode=b.dataset.mode;
    if(b.hasAttribute('data-all'))all=Boolean(+b.dataset.all);
    if(b.hasAttribute('data-reset')){mode='manual';g=32;all=false;$('[data-delay]').checked=false}
    show();
  };
  show();
  return {describe:()=> (all?'Все рейсы':'Дальние')+', максимум '+($('[data-delay]').checked?90:60)+', прогноз '+num(g)+'. '+out.textContent};
}

window.PAGE = {
  id: "ml-1-2",
  short: "ML-01",
  title: "Как модель учится на доставках",
  where: "модуль ML, тема 01 «Первый прогноз доставки», урок 1.2",
  aiData: "Заказ № 417 нужно было отвезти за 4,8 км. В архиве магазина десять поездок, от 18 минут до часа. Откуда на тестовом экране взялись именно 38 минут? И почему для дома на соседней улице та же таблица даёт прогноз 22 минуты?",
  code: {
  "demo1": {
    "title": "Чему равны три медианы",
    "lang": "python",
    "code": "from statistics import median\n\nnear = [18, 20, 22, 24, 26]\nfar = [32, 34, 38, 42, 60]\nprint(\"Один прогноз:\", median(near + far))\nprint(\"До 3 км:\", median(near))\nprint(\"От 3 км:\", median(far))\nkm = 4.8\nprint(\"Заказ 417:\", median(near) if km < 3 else median(far))",
    "badge": "Python 3.11",
    "note": "При чётной длине списка median берёт среднее двух центральных чисел.",
    "out": "Один прогноз: 29.0\nДо 3 км: 22\nОт 3 км: 38\nЗаказ 417: 38"
  },
  "demo2": {
    "title": "Две ошибки на тех же поездках",
    "lang": "python",
    "code": "from statistics import median\n\ngroups = [[18, 20, 22, 24, 26], [32, 34, 38, 42, 60]]\nall_times = groups[0] + groups[1]\ncommon = median(all_times)\none = sum(abs(y - common) for y in all_times)\ntwo = 0\nfor group in groups:\n    guess = median(group)\n    two += sum(abs(y - guess) for y in group)\nprint(\"Промахи в сумме:\", one, two)\nprint(\"В среднем:\", one / len(all_times), two / len(all_times))",
    "badge": "Python 3.11",
    "note": "Делим обе суммы на общее число поездок. Так каждый заказ получает один голос.",
    "out": "Промахи в сумме: 96.0 48\nВ среднем: 9.6 4.8"
  }
},
  materials: [
  [
    "train.csv",
    "Десять завершённых доставок для обучения"
  ],
  [
    "example1.py",
    "Чему равны три медианы"
  ],
  [
    "example2.py",
    "Две ошибки на тех же поездках"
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
    "ml-1-2-delivery-model.md",
    "Текст урока в Markdown"
  ]
],
  glossary: {
  "param": {
    "t": "Параметр модели",
    "en": "model parameter",
    "d": "Число, которое определяют по обучающим примерам. В нашем правиле два таких числа, по одному для каждой группы."
  },
  "abs": {
    "t": "Абсолютная ошибка",
    "en": "absolute error",
    "d": "Модуль разности факта и прогноза. Указывает, насколько велик промах, независимо от его направления."
  },
  "mae": {
    "t": "Средняя абсолютная ошибка",
    "en": "mean absolute error, MAE",
    "d": "Сумма абсолютных ошибок, делённая на число прогнозов. Для времени в пути выражается в минутах."
  },
  "med": {
    "t": "Медиана",
    "en": "median",
    "d": "Середина упорядоченного ряда. Для чётного числа значений здесь берём среднее двух центральных."
  },
  "base": {
    "t": "Базовая модель",
    "en": "baseline",
    "d": "Способ получить результат, с которым сравнивают новый прогноз. Магазин использует общую медиану на десяти старых поездках."
  },
  "loss": {
    "t": "Функция потерь",
    "en": "loss function",
    "d": "Численная мера цены ошибки для одного наблюдения. При обучении минимизируют, например, сумму или среднее таких значений."
  }
},
  prompts: [
  [
    "Поиск минимума",
    "Дай пять длительностей. Предложи двигать прогноз по минуте и считать, сколько промахов сократится. Не называй медиану до моей попытки."
  ],
  [
    "Неравные группы",
    "Придумай две группы разного размера. Проверь, правильно ли я объединил их средние абсолютные ошибки."
  ]
],
  scene: {parts: [{"n": "01", "name": "Поездки", "s": [0, 1]}, {"n": "02", "name": "Одна оценка", "s": [2, 3]}, {"n": "03", "name": "Две группы", "s": [4, 5]}, {"n": "04", "name": "Прогноз", "s": [6, 7]}],
    steps: [
  {
    "title": "Десять завершённых рейсов",
    "body": "<p>Каждая точка обозначает одну доставку. Слева короткая поездка на&nbsp;18&nbsp;минут. Справа рейс, который занял целый час. По&nbsp;горизонтали отложены минуты, у&nbsp;каждой поездки своя строка.</p>",
    "dur": 8352
  },
  {
    "title": "Попробуем 25 минут",
    "body": "<p>Проведём линию у&nbsp;числа 25. Длина каждого отрезка до&nbsp;линии равна абсолютной ошибке. Четыре рейса короче прогноза и&nbsp;шесть длиннее.</p>",
    "dur": 6144
  },
  {
    "title": "Между 26 и 32",
    "body": "<p>У&nbsp;отметки 29 по&nbsp;пять точек с&nbsp;каждой стороны. Если сдвинуть прогноз на&nbsp;минуту вправо, пять промахов вырастут, пять сократятся. Их сумма останется прежней.</p>",
    "dur": 7344
  },
  {
    "title": "Общая медиана",
    "body": "<p>Упорядочим десять чисел. В&nbsp;центре 26 и&nbsp;32. Их среднее равно 29. Мы получили прогноз для&nbsp;любого адреса и&nbsp;среднюю ошибку в&nbsp;9,6&nbsp;минуты на&nbsp;знакомых поездках.</p>",
    "dur": 7344
  },
  {
    "title": "Разделим по маршруту",
    "body": "<p>Расположим сверху пять рейсов короче 3&nbsp;км, а&nbsp;снизу все остальные. У&nbsp;каждой группы теперь своя середина. Границу по&nbsp;расстоянию мы выбрали заранее.</p>",
    "dur": 7008
  },
  {
    "title": "Ближние адреса",
    "body": "<p>В&nbsp;верхней группе по&nbsp;две точки по&nbsp;обе стороны от&nbsp;22. Общая длина отрезков здесь сократилась с&nbsp;35 до&nbsp;12&nbsp;минут. Для&nbsp;дальней группы пока оставим 29.</p>",
    "dur": 6912
  },
  {
    "title": "Для дальних берём 38",
    "body": "<p>Медиана в&nbsp;нижней группе равна 38. Даже у&nbsp;самой долгой поездки промах снизился с&nbsp;31 до&nbsp;22&nbsp;минут. У&nbsp;рейса на&nbsp;32&nbsp;минуты он, наоборот, вырос.</p>",
    "dur": 6576
  },
  {
    "title": "Прогноз для № 417",
    "body": "<p>Путь длиной 4,8&nbsp;км попадает в&nbsp;нижнюю группу. Ответ модели&nbsp;— 38&nbsp;минут. Для&nbsp;нового заказа хватило одного сравнения с&nbsp;границей в&nbsp;3&nbsp;км.</p>",
    "dur": 7824
  }
],
    aiNote: "Точки на минутной шкале разделяются на две группы. Длина соединительных линий показывает величину промаха.", mount },
  widgets: {lab},
  questions: {
    q1: {"sec": "method", "q": "В дальней группе пять поездок с медианой 38 минут. Вместо 60 минут у самой долгой поездки записали 90. Какой прогноз теперь даёт медиана?", "opts": [["44 минуты"], ["38 минут", 1], ["52 минуты"]], "why": "После сортировки по-прежнему в центре стоит 38. На шесть минут вырастет среднее. Число 52 — величина промаха для рейса на 90 минут."},
    q2: {"sec": "check", "q": "Десять поездок упорядочили по времени. Пятая заняла 26 минут, шестая — 32. Что станет с абсолютными ошибками, если увеличить прогноз с 29 до 30 минут?", "opts": [["Пять вырастут, пять уменьшатся", 1], ["Шесть ошибок уменьшатся"], ["Все ошибки уменьшатся"]], "why": "Пять поездок короче обоих прогнозов, для них ошибка вырастет на минуту. У остальных пяти она на минуту сократится. Сумма останется прежней."},
    q3: {"sec": "check", "q": "Какое число напечатает программа для пути ровно 3 км?", "opts": [["22"], ["29"], ["38", 1]], "why": "Ровно 3 км не удовлетворяют строгому неравенству. Выбираем дальнюю группу. Общая медиана в этом выражении не используется.", "code": "km = 3.0\nprint(22 if km < 3 else 38)", "lang": "python"},
    q4: {"sec": "check", "q": "Для двух рейсов сумма абсолютных ошибок равна 10 минутам, ещё для восьми — 16 минутам. Чему равна MAE на всех десяти?", "opts": [["3,5 минуты"], ["2,6 минуты", 1], ["13 минут"]], "why": "Складываем 10 и 16, затем делим на десять рейсов. Значение 3,5 получилось бы при равном весе двух разных по размеру групп. Деление суммы на два даёт среднее по суммам групп."},
    q5: {"sec": "check", "q": "Границу между близкими и дальними адресами предложил диспетчер. Что программа определила по прошлым рейсам при обучении?", "opts": [["Границу в 3 км"], ["Длительность следующего рейса"], ["Прогнозы для групп — 22 и 38 минут", 1]], "why": "Границу предложил диспетчер. По времени прошлых поездок программа нашла медиану для каждой группы. Фактическое время новой доставки можно узнать только после вручения."},
    q6: {"sec": "check", "q": "В данных за неделю все поездки короче 3 км. Как при отправке дать прогноз для первого дальнего адреса, если нужны медианы по группам?", "opts": [["Взять проверенный запасной прогноз", 1], ["Для пустой группы использовать нулевую медиану"], ["Добавить рейс в расчёт до вручения"]], "why": "У пустой группы нет медианы, а время новой поездки пока неизвестно. Заранее выберите и проверьте запасное правило. Отмечайте случаи, когда оно пригодилось."}
  }
};
})();
