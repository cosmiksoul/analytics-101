(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["День архива", "За один день магазин сохраняет 4 ГиБ. В расчётном архиве 365 таких частей.", "4 ГиБ в день", "Умножить на 365", "1 460 ГиБ", "Один год"], ["Хранение", "Архив держим весь месяц. За повторные чтения дополнительного места в нём не появляется.", "1 460 ГиБ", "По 0,02 балла", "29,20 балла", "За месяц"], ["Доставка", "Внешняя выгрузка за месяц составляет 10 ГиБ. Прибавляем её к хранению один раз.", "10 ГиБ", "По 0,10 балла", "Плюс 1 балл", "База 30,20"], ["Обычный день", "Утром требуется перечитать один раздел. В этом варианте считаем только плату за чтение.", "4 ГиБ", "По 0,05 балла", "0,20 балла", "Один запуск"], ["Месяц", "За 30 дней программа обработает 120 ГиБ. Прибавим хранение и передачу.", "30 × 0,20", "Плюс 30,20", "36,20 балла", "Остаток 23,80"], ["Год поверх месяца", "Дополнительный запрос прочитает весь архив. Месячный предел 60 баллов уже не соблюдается.", "1 460 ГиБ", "Плюс 73 балла", "109,20 балла", "Сверх на 49,20"], ["Оплата мощности", "Пересчитаем те же работы по времени. За месяц получилось 60 и ещё 90 минут.", "150 мин", "2,5 часа по 3 балла", "30,20 + 7,50", "37,70 балла"], ["Проверка до чтения", "Для запроса с оплатой за объём ставим предел 100 ГиБ. Годовой объём больше в 14,6 раза.", "1 460 ГиБ", "Сравнить со 100 ГиБ", "Запуск отклонён", "Расхода нет"]];
  const experiment = ["Хватит ли 60 баллов на месяц", "Изменяйте частоту и число читаемых дней. Итоги в двух последних столбцах относятся к разным способам оплаты. Сравните каждый с пределом отдельно.", ["Статья", "За чтение", "По времени"], [["Один день", [["Общие", "30,20", "30,20"], ["Вычисления", "6,00", "3,00"], ["Месяц", "36,20", "33,20"]], "Оба проходят", "За месяц 120 ГиБ чтения или 60 минут работы. Каждый запрос меньше 100 ГиБ."], ["Ещё год", [["Общие", "30,20", "30,20"], ["Вычисления", "79,00", "7,50"], ["Месяц", "109,20", "37,70"]], "При чтении превышение", "Такова смета до применения ограничения. Разовый запрос 1 460 ГиБ не пройдёт проверку на 100 ГиБ."], ["Каждый час", [["Общие", "30,20", "30,20"], ["Вычисления", "144,00", "72,00"], ["Месяц", "174,20", "102,20"]], "Оба выше 60", "Каждый из 720 отдельных запросов проходит проверку на объём. Месячный расход слишком велик."], ["По 8 ГиБ", [["Общие", "59,40", "59,40"], ["Вычисления", "12,00", "3,00"], ["Месяц", "71,40", "62,40"]], "Вырос архив", "Дневной объём удвоил плату за хранение. Для чистоты сравнения время одной задачи оставили прежним."], ["Семь дней каждое утро", [["Общие", "30,20", "30,20"], ["Вычисления", "42,00", "3,00"], ["Месяц", "72,20", "33,20"]], "Чтение выше 60", "Каждое утро берём 28 ГиБ, за месяц 840 ГиБ. Две минуты при таком объёме надо подтвердить замером."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "14.2";
  const parts = [{"n": "01", "name": "Тариф", "s": [0, 1]}, {"n": "02", "name": "Расписание", "s": [2, 3]}, {"n": "03", "name": "Пересчёт", "s": [4, 5]}, {"n": "04", "name": "Ограничение", "s": [6, 7]}];
// Состояние анимации рассчитывается из номера шага и времени плеера.
function mount(root,api) {
  let last=-1, nodes, wires, outcome;
  const icons=[
    'M5 5h22v21H5zM5 12h22M5 19h22M13 5v21',
    'M5 9h20m-6-6 6 6-6 6M27 23H7m6 6-6-6 6-6',
    'M6 5h20v22H6zM10 16l4 4 8-9'
  ];
  return {render(k,p) {
    if(k!==last) {
      last=k;
      const frame=frames[k];
      const rows=frame.slice(2,5).map((txt,j)=>
        '<div class="flow-node"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" d="'+icons[j]+'"/></svg><div><small>'+labels[j]+'</small><b>'+escapeText(txt)+'</b></div></div>'
      );
      root.innerHTML='<div class="flow-board">'+rows.join('<div class="flow-wire"><span></span></div>')+
        '<div class="flow-final">'+escapeText(frame[5])+'</div></div>';
      nodes=root.querySelectorAll('.flow-node');
      wires=root.querySelectorAll('.flow-wire span');
      outcome=root.querySelector('.flow-final');
      api.hud('ch',lessonNum); api.hud('seq',(k+1)+' / '+frames.length);
    }
    nodes.forEach((node,j)=>{
      const t=Math.min(1,Math.max(0,(p-.28*j)*5));
      node.style.setProperty('--alpha',.42+t*.58);
      node.style.transform='translateY('+(1-t)*5+'px)';
      node.classList.toggle('flow-active',p>=.28*j && (j===2||p<.28*(j+1)));
    });
    wires.forEach((wire,j)=>wire.style.transform='scaleY('+Math.min(1,Math.max(0,(p-.14-.28*j)*6))+')');
    outcome.style.opacity=.16+.84*Math.min(1,Math.max(0,(p-.72)*5));
  }};
}

// Две независимо выбираемые поставки. Изменения выделяются только в соответствующих ячейках.
function lab(box) {
  const [heading,hint,columns,variants]=experiment;
  const esc=escapeText;
  let chosen=0, compare=false, previous=0, hide=false;
  const buttons=variants.map(([title],i)=>'<button type="button" data-case="'+i+'">'+esc(title)+'</button>').join('');
  box.innerHTML='<div class="block-hd"><span class="t">'+esc(heading)+' <i>интерактив</i></span><button class="btn ghost small" type="button" data-reset>Сбросить</button></div>'+
    '<p class="hint">'+esc(hint)+'</p><div class="tabs" role="group" aria-label="Выбор варианта">'+buttons+'</div>'+
    '<div class="flow-tools"><button type="button" class="btn ghost small" data-pair aria-pressed="false">Сравнить два варианта</button>'+
    '<button type="button" class="btn ghost small" data-blind aria-pressed="false">Скрыть итог</button></div>'+
    '<div class="flow-before" hidden><label>Сравнить с <select aria-label="Второй вариант"></select></label><span>Подсвечены отличия по строкам</span></div>'+
    '<div class="flow-tables"></div><div class="status" aria-live="polite"></div>';
  const find=s=>box.querySelector(s);
  function table(index,second) {
    const [name,rows,summary]=variants[index];
    const base=variants[previous][1];
    const list=rows.map((row,i)=>'<tr>'+row.map((value,j)=>{
      const byKey=base.filter(x=>String(x[0])===String(row[0]));
      const ref=byKey.length===1 && rows.filter(x=>String(x[0])===String(row[0])).length===1 ? byKey[0] : base[i];
      const changed=compare && !second && String((ref||[])[j])!==String(value);
      return '<td'+(changed?' class="flow-changed"':'')+'>'+esc(value)+'</td>';
    }).join('')+'</tr>').join('');
    return '<div class="flow-tab"><div class="flow-tabtitle">'+esc(name)+'</div>'+
      '<table><thead><tr>'+columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+list+'</tbody></table>'+
      '<div class="flow-answer">'+(hide?'Итог скрыт':esc(summary))+'</div></div>';
  }
  function update(){
    box.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.case===chosen));
    find('[data-pair]').setAttribute('aria-pressed',compare);
    find('[data-pair]').textContent=compare?'Оставить один вариант':'Сравнить два варианта';
    find('[data-blind]').setAttribute('aria-pressed',hide);
    find('[data-blind]').textContent=hide?'Показать итог':'Скрыть итог';
    find('.flow-before').hidden=!compare;
    find('select').innerHTML=variants.map(([title],i)=>i===chosen?'':'<option value="'+i+'" '+(previous===i?'selected':'')+'>'+esc(title)+'</option>').join('');
    find('.flow-tables').classList.toggle('flow-pair',compare);
    find('.flow-tables').innerHTML=(compare?table(previous,true):'')+table(chosen,false);
    find('.status').innerHTML=hide?'Предскажите результат и откройте итог.':
      (compare?'<div><b>'+esc(variants[previous][0])+'</b> · '+esc(variants[previous][3])+'</div>':'')+
      '<div>'+(compare?'<b>'+esc(variants[chosen][0])+'</b> · ':'')+esc(variants[chosen][3])+'</div>';
  }
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.case!==undefined) {
      const next=+b.dataset.case;
      if(next!==chosen && (!compare || previous===next))previous=chosen;
      chosen=next;
    }else if(b.hasAttribute('data-reset')) {chosen=0; previous=0; compare=false; hide=false;}
    else if(b.hasAttribute('data-blind')) hide=!hide;
    else if(b.hasAttribute('data-pair')) {
      compare=!compare;
      if(chosen===previous)previous=chosen===0?1:0;
    }else return;
    update();
  });
  find('select').addEventListener('change',e=>{previous=+e.target.value;update()});
  update();
  return {describe:()=>[heading,find('.flow-tables').innerText,find('.status').innerText].join(' · ')};
}
// Вся арифметика опыта находится в workshop.render этой страницы.
const ui = (() => {
  const esc = x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const num = (x,d=0)=>Number(x).toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d}).replaceAll('\xa0','\u202f');
  const paint=x=>'ws-'+(['teal','blue','gold','red','muted'].includes(x)?x:'teal');
  const wrap=(name,rows,fn)=>'<div class="ws-'+name+'">'+rows.map(fn).join('')+'</div>';
  const pair=(a,b)=>'<b>'+esc(a)+'</b><span>'+esc(b)+'</span>';
  return {esc,num,
    code:s=>'<pre class="ws-code"><code>'+esc(s)+'</code></pre>',
    stats:rows=>wrap('stats',rows,([a,b,c])=>'<div class="'+paint(c)+'"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>'),
    flow:rows=>wrap('flow',rows,([a,b,c])=>'<div class="'+paint(c)+'">'+pair(a,b)+'</div>'),
    line:rows=>wrap('line',rows,([a,b,c])=>'<div class="'+paint(c)+'">'+pair(a,b)+'</div>'),
    strip:rows=>wrap('strip',rows,([a,c,b])=>'<span class="'+paint(c)+'" title="'+esc(b)+'">'+esc(a)+'</span>'),
    table:(h,rows,mark=[])=>'<div class="ws-table" tabindex="0"><table><thead><tr>'+h.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(mark.includes(i)?' class="ws-mark"':'')+'>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>',
    bars:(rows,max)=>{
      const ceil=max||Math.max(1,...rows.map(x=>Math.abs(+x[1])));
      return wrap('bars',rows,([a,b,c,d])=>'<div class="'+paint(c)+'"><span>'+esc(a)+'</span><div><i style="width:'+Math.min(100,100*Math.abs(+b)/ceil).toFixed(3)+'%"></i></div><b>'+esc(d??num(b))+'</b></div>');
    },
    stack:rows=>{
      const total=rows.reduce((s,r)=>s+Math.max(+r[1],0),0);
      return wrap('stack',rows,([a,b,c])=>'<i class="'+paint(c)+'" style="width:'+(total>0?Math.max(0,100*b/total):0)+'%" title="'+esc(a)+'"></i>')+wrap('legend',rows,([a,b,c])=>'<span class="'+paint(c)+'">'+esc(a)+' · '+esc(b)+'</span>');
    }
  };
})();

function sandbox(box){
  const controls=workshop.controls, id=key=>'w-'+key;
  const {esc,num}=ui;
  const lookup=s=>box.querySelector(s);
  const state=Object.fromEntries(controls.map(([k,l,x])=>[k,x]));
  const of=k=>controls.find(x=>x[0]===k);
  const format=(c,x)=>num(x,String(c[5]??1).split('.')[1]?.length||0)+(c[6]?' '+c[6]:'');
  function field([key,label,val,a,b,step=1]){
    const title=esc(label), name=id(key);
    if(typeof val==='boolean')return '<label class="ws-choice"><input type="checkbox" data-bind="'+key+'">'+title+'</label>';
    if(Array.isArray(a))return '<fieldset><legend>'+title+'</legend><div class="ws-options">'+a.map(([value,name],i)=>'<button type="button" data-key="'+key+'" data-opt="'+i+'">'+esc(name)+'</button>').join('')+'</div></fieldset>';
    return '<div class="ws-slider"><div><label for="'+name+'">'+title+'</label><output for="'+name+'" data-number="'+key+'"></output></div><input data-bind="'+key+'" id="'+name+'" type="range" min="'+a+'" max="'+b+'" step="'+step+'"></div>';
  }
  box.innerHTML='<div class="block-hd"><span class="t">'+esc(workshop.title)+' <i>практикум</i></span><button type="button" class="btn ghost small" data-initial>Сбросить</button></div><div class="ws-hint">'+esc(workshop.hint)+'</div><div class="ws-grid"><div class="ws-controls">'+controls.map(field).join('')+'</div><div class="ws-display"><div class="ws-canvas"></div><div class="ws-answer" aria-live="polite" aria-atomic="true"><b></b><span></span></div></div></div>';
  let last;
  function redraw(){
    box.querySelectorAll('[data-key]').forEach(btn=>{
      const k=btn.dataset.key;
      btn.setAttribute('aria-pressed',state[k]===of(k)[3][+btn.dataset.opt][0]);
    });
    box.querySelectorAll('[data-bind]').forEach(el=>{
      const k=el.dataset.bind,x=state[k];
      if(el.type==='checkbox')el.checked=x;
      else {
        el.value=x;
        const msg=format(of(k),x);
        el.setAttribute('aria-valuetext',msg);
        lookup('[data-number="'+k+'"]').textContent=msg;
      }
    });
    last=workshop.render({...state},ui);
    lookup('.ws-canvas').innerHTML=last.view;
    lookup('.ws-answer').dataset.tone=last.tone||'ok';
    lookup('.ws-answer b').textContent=last.result;
    lookup('.ws-answer span').textContent=last.why;
  }
  box.addEventListener('input',e=>{
    const el=e.target,k=el.dataset.bind;
    if(!k)return;
    state[k]=el.type==='checkbox'?el.checked:el.valueAsNumber;
    redraw();
  });
  box.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    const key=btn.dataset.key;
    if(btn.hasAttribute('data-initial'))controls.forEach(c=>state[c[0]]=c[2]);
    else if(key)state[key]=of(key)[3][+btn.dataset.opt][0];
    else return;
    redraw();
  });
  redraw();
  return {redraw,describe:()=>[workshop.title,...controls.map(c=>c[1]+' — '+(Array.isArray(c[3])?c[3].find(x=>x[0]===state[c[0]])[1]:typeof c[2]==='boolean'?(state[c[0]]?'да':'нет'):format(c,state[c[0]]))),last.result,last.why].join(' · ')};
}
const workshop = {
  title:'Поместится ли расписание в месячный бюджет',
  hint:'При 4 ГиБ на день найдите частоту, на которой расходы за чтение превысят 60 баллов всего на 0,20.',
  controls:[
    ['g','Объём одного дня',4,1,8,1,'ГиБ'],
    ['n','Регулярных запусков в день',1,1,24,1],
    ['d','Читать дней за запуск',1,1,30,1],
    ['year','Добавить один пересчёт года',false],
    ['budget','Бюджет в баллах',60,30,150,5]
  ],
  render(v,u){
    const stock=v.g*365, regular=v.n*30, part=v.g*v.d, year=v.year?stock:0;
    const limit=Math.max(part,year), base=stock*2+100;
    const read=(part*regular+year)*5, time=(regular*2+(v.year?90:0))*5;
    const scan=base+read, power=base+time, budget=v.budget*100;
    const fmt=n=>u.num(n/100,2);
    const note=n=>n>budget?'сверх на '+fmt(n-budget):'остаток '+fmt(budget-n);
    return {
      result:'По чтению '+fmt(scan)+' · по времени '+fmt(power),
      why:'Вариант по объёму — '+note(scan)+'. По времени — '+note(power)+'. '+(limit>100?'Запрос на '+u.num(limit)+' ГиБ превышает предел 100 ГиБ. Смета до ограничения.':'Каждый запрос укладывается в 100 ГиБ.'),
      view:u.table(['Статья','Чтение','Время'],[['Хранение',fmt(stock*2),fmt(stock*2)],['Передача','1,00','1,00'],['Расписание',fmt(part*regular*5),fmt(regular*10)],['За год',fmt(year*5),fmt(v.year?450:0)]])+
        u.bars([['Бюджет',v.budget,'muted'],['Чтение',scan/100,scan>budget?'red':'teal',fmt(scan)],['Время',power/100,power>budget?'red':'blue',fmt(power)]])+
        u.stats([['Самый большой запрос',u.num(limit)+' ГиБ',limit>100?'red':'teal'],['Всего к чтению',u.num(part*regular+year)+' ГиБ']]),
      tone:limit>100||Math.min(scan,power)>budget?'bad':Math.max(scan,power)>budget?'warn':'ok'
    };
  },
  tests:[[{},'По чтению 36,20 · по времени 33,20'],[{year:true},'109,20 · по времени 37,70'],[{n:5},'60,20'],[{n:24},'174,20 · по времени 102,20'],[{g:8},'71,40'],[{d:7},'72,20']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Сколько в сцене добавляет год при оплате по прочитанному объёму?", "opts": [["6 баллов"], ["73 балла", 1], ["109,20 балла"]], "why": "Год даёт 1 460 × 0,05 = 73 балла. Последняя сумма уже включает обычный месяц."},
    q2: {"sec": "code", "q": "Зачем в коде отдельно учитывается stock?", "opts": [["Чтобы посчитать хранение и объём всего архива", 1], ["Чтобы измерить длительность запуска"], ["Чтобы сложить два тарифа"]], "why": "Размер архива влияет на постоянные расходы и полный пересчёт. Время вносят отдельно.", "code": "stock = daily_gib * 365", "lang": "python"},
    q3: {"sec": "method", "q": "Почему 720 отдельных запросов не остановит ограничение в 100 ГиБ?", "opts": [["Они выполняются ночью"], ["Они не читают данные"], ["Каждый запрашивает всего 4 ГиБ", 1]], "why": "Лимит одного запуска не накапливает предшествующие расходы. Для месяца нужна отдельная проверка."},
    q4: {"sec": "method", "q": "Какую сумму выбрать для месяца с пересчётом по времени?", "opts": [["109,20 + 37,70"], ["37,70", 1], ["Только 4,50"]], "why": "К общей части прибавляют 150 оплаченных минут. 4,50 относится только к дополнительному расчёту, два способа оплаты не суммируют."},
    q5: {"sec": "method", "q": "Как уменьшить чтение при доказанной ошибке за последние семь дней?", "opts": [["Проверить и ограничить нужные разделы", 1], ["Оставить одну строку ответа"], ["Переименовать архив"]], "why": "Даты в условии позволяют затронуть только нужную часть данных при подходящем разбиении. Объём результата сам по себе не определяет чтение."}
  };
  window.PAGE = {
    id:"de-14-2", short:"DE-14", title:"Сколько стоит пересчёт", where:"модуль «Дата инженерия», тема 14 «Облачная инфраструктура и стоимость», страница 14.2",
    aiData:"У магазина уже есть полный архив за 365 дней. Один дневной раздел занимает 4 ГиБ. Гибибайт равен 1 073 741 824 байтам. Ежедневно магазин добавляет один день и убирает из расчётного архива самый старый. Для простоты считаем, что средний объём хранения весь месяц равен 365 × 4 = 1 460 ГиБ. В месяце ровно 30 дней.",
    scene: {parts, mount, info:"Стоимость пересчёта", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Представьте, что аналитик выгружает всего одну цифру за год. Чтобы её получить, программе понадобилось прочитать все дневные разделы таблицы. Если поставщик считает объём обработанных данных, короткий ответ может оказаться дороже подробного отчёта за один день."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from decimal import Decimal as D\n\n# Все ставки в условных баллах.\nREAD, HOUR = D(\"0.05\"), D(\"3\")\nSTORAGE, TRANSFER = D(\"0.02\"), D(\"0.10\")\nRUN_LIMIT, MONTH_LIMIT = 100, D(\"60\")\n\n\ndef estimate(daily_gib=4, runs_day=1, year_runs=0, partitions=1):\n    stock = daily_gib * 365\n    runs = runs_day * 30\n    reads = daily_gib * partitions * runs + stock * year_runs\n    minutes = 2 * runs + 90 * year_runs\n    base = stock * STORAGE + 10 * TRANSFER\n    by_read = base + reads * READ\n    by_time = base + D(minutes) / 60 * HOUR\n    largest = max(daily_gib * partitions, stock if year_runs else 0)\n    return reads, minutes, by_read, by_time, largest <= RUN_LIMIT\n\n\nfor kwargs in [{}, {\"year_runs\": 1}, {\"runs_day\": 24},\n               {\"daily_gib\": 8}, {\"partitions\": 7}]:\n    size, minutes, scan, hours, fits = estimate(**kwargs)\n    print(size, minutes, f\"{scan:.2f}\", f\"{hours:.2f}\",\n          \"запрос\", fits, \"месяц по чтению\", scan <= MONTH_LIMIT)\nassert estimate() == (120, 60, D(\"36.20\"), D(\"33.20\"), True)\nassert estimate(year_runs=1)[2:] == (D(\"109.20\"), D(\"37.70\"), False)", "out": "120 60 36.20 33.20 запрос True месяц по чтению True\n1580 150 109.20 37.70 запрос False месяц по чтению False\n2880 1440 174.20 102.20 запрос True месяц по чтению False\n240 60 71.40 62.40 запрос True месяц по чтению False\n840 60 72.20 33.20 запрос True месяц по чтению False"}}, glossary:{"word1": {"t": "Гибибайт", "en": "Gibibyte", "d": "Единица объёма, равная 2 в степени 30 байтам."}, "word2": {"t": "Единица тарификации", "en": "Billing unit", "d": "Величина, на которую умножают ставку при расчёте оплаты."}, "word3": {"t": "Предварительная оценка", "en": "Dry run", "d": "Оценка запроса до выполнения основного расчёта."}, "word4": {"t": "Вычислительная мощность", "en": "Compute capacity", "d": "Объём предоставленных вычислительных ресурсов."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["limit.json", "Образец конфигурации запроса BigQuery для предварительной оценки и ограничения объёма."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-14-2-backfill-cost.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Сколько стоит пересчёт». Задание — При неизменном архиве магазин запускает чтение одного раздела четыре раза в сутки. Каждый запуск по-прежнему занимает две минуты. Найдите оба месячных итога и проверьте пределы. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Хватит ли 60 баллов на месяц». Сравни условия «Один день» и «Семь дней каждое утро». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Сколько стоит пересчёт» есть раздел «Каких величин в модели нет». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
