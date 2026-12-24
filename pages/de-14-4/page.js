(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Исходные строки", "По каждому из трёх заказов доступны два среза. Аналитик указал более раннюю границу.", "3 заказа", "По 2 состояния", "6 строк", "Старт 07:30"], ["Условие отчёта", "Берём только оплаченные заказы в первом срезе. Позднюю отмену сверяем отдельно.", "До 10 марта", "3 оплаты", "9 360 ₽", "Срок 08:00"], ["Подготовка в AWS", "Сначала принимаем объект в S3, затем Glue готовит проверенный файл для аналитической базы.", "S3 за 4 мин", "Glue за 9 мин", "Готовый Parquet", "07:43"], ["Расчёт в Redshift", "Читаем файл в таблицу и запускаем сверку. Из полного получаса осталось восемь минут.", "COPY за 5 мин", "SQL за 4 мин", "9 360 ₽", "07:52"], ["Запуск в Google Cloud", "На второй схеме снова начинаем в 07:30. Управляемый Airflow замечает готовность объекта и запускает загрузку.", "Cloud Storage за 4 мин", "Airflow за 2 мин", "Задание принято", "07:36"], ["Расчёт в BigQuery", "Подготовка и вычисление суммы выполняются уже внутри аналитической базы.", "Загрузка за 5 мин", "SQL за 6 мин", "9 360 ₽", "07:47"], ["Проверка второго среза", "У заказа 1017 больше нет статуса оплаты. В обоих вариантах результат должен уменьшиться на одну и ту же сумму.", "До 12 марта", "9 360 − 2 860", "6 500 ₽", "Совпадение"], ["Суточное расписание", "Для одного расчёта сравниваем расход на запуск и выделенную среду. Оба варианта успевают к восьми.", "AWS и Google", "1 запуск в сутки", "10 и 28 баллов", "Предел 100"]];
  const experiment = ["Как изменится решение о размещении", "Сравните маршруты при разной частоте и попробуйте разместить Redshift в другом регионе или отозвать чтение у загрузчика BigQuery.", ["Маршрут", "Минуты", "Баллы за сутки"], [["Раз в день", [["AWS", "22", "10"], ["Google", "17", "28"]], "Оба успевают", "У первого пути меньше расходов, у второго дополнительно пять минут запаса."], ["Семь раз", [["AWS", "22", "70"], ["Google", "17", "70"]], "Равные расходы", "Семь запусков по 10 баллов равны семи по 7 с добавкой 21 балла."], ["Каждый час", [["AWS", "22", "240"], ["Google", "17", "189"]], "Оба выше 100", "При сохранении длительности отдельный запуск успевает. За сутки средств не хватит."], ["Redshift в другом регионе", [["AWS", "Проверить регион", "—"], ["Google", "17", "28"]], "Первый путь прерван", "Для COPY из Parquet выбранное сочетание регионов S3 и Redshift не подходит."], ["Нет чтения объекта", [["AWS", "22", "10"], ["Google", "Нет доступа", "—"]], "Второй путь прерван", "Оркестратор может принять задание, но загрузка не сможет прочитать исходную партию."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "14.4";
  const parts = [{"n": "01", "name": "Контракт", "s": [0, 1]}, {"n": "02", "name": "AWS", "s": [2, 3]}, {"n": "03", "name": "Google Cloud", "s": [4, 5]}, {"n": "04", "name": "Выбор", "s": [6, 7]}];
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
  title:'Какой маршрут выдержит задержку поставки',
  hint:'Задержите исходный файл на десять минут. Остаётся ли выбор между двумя маршрутами при 11 запусках и отказе чтения?',
  controls:[
    ['lag','Ожидание входа',0,0,20,1,'мин'],
    ['runs','Запусков за сутки',1,1,24,1],
    ['share','Доля расходов Airflow','21',[['21','Вся среда · 21'],['7','Треть · 7'],['0','Уже оплачено · 0']]],
    ['access','Проверка поставки','ok',[['ok','Доступы есть'],['region','Redshift в другом регионе'],['no','Нет чтения Cloud Storage']]],
    ['priority','Если оба подходят','cost',[['cost','Меньше расходов'],['speed','Раньше готово']]]
  ],
  render(v,u){
    const time=mins=>String(7+Math.floor((30+mins)/60)).padStart(2,'0')+':'+String((30+mins)%60).padStart(2,'0');
    const ways=[{name:'AWS',m:v.lag+4+9+5+4,b:10*v.runs,err:v.access==='region'?'Регион':null},
       {name:'Google Cloud',m:v.lag+4+2+5+6,b:7*v.runs+Number(v.share),err:v.access==='no'?'Отказ чтения':null}];
    const good=w=>!w.err&&w.m<=30&&w.b<=100;
    const eligible=ways.filter(good).sort((a,b)=>v.priority==='speed'?a.m-b.m:a.b-b.b||a.m-b.m);
    const picked=eligible[0];
    const reason=w=>w.err||[w.m>30?'опоздание на '+(w.m-30)+' мин':'',w.b>100?'перерасход '+(w.b-100):''].filter(Boolean).join(', ')||'обе проверки пройдены';
    return {
      result:picked?'Выбран '+picked.name+' · '+time(picked.m)+' · баллов '+picked.b:'Подходящих маршрутов 0',
      why:ways.map(w=>w.name+' — '+reason(w)+'.').join(' ')+(eligible.length===2&&ways[0].b===ways[1].b?' При одинаковой цене берём более ранний результат.':''),
      view:u.line([['07:30','Начинаем ждать вход','muted'],[time(v.lag),'Файл готов к передаче','blue'],['08:00','Срок аналитика','gold']])+
        u.table(['Путь','Готовность','Баллы'],ways.map(w=>[w.name,w.err||time(w.m),w.err?'—':w.b]),picked?[ways.indexOf(picked)]:[])+
        u.bars([['Доступно',30,'muted','30 мин'],...ways.filter(w=>!w.err).map(w=>[w.name,w.m,w.m>30?'red':'teal',w.m+' мин'])],Math.max(30,...ways.map(w=>w.m))),
      tone:picked?'ok':'bad'
    };
  },
  tests:[[{},'Выбран AWS · 07:52 · баллов 10'],[{lag:10},'Google Cloud · 07:57'],[{runs:11,lag:9},'Google Cloud · 07:56 · баллов 98'],[{runs:11,lag:9,access:'no'},'маршрутов 0'],[{lag:14},'маршрутов 0'],[{share:'7',runs:3},'Google Cloud · 07:47 · баллов 28']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Что в сцене происходит в 07:43 на первом пути?", "opts": [["Подготовлен Parquet после Glue", 1], ["Опубликована сводка"], ["Началась передача исходного объекта"]], "why": "От начала прошло четыре минуты на S3 и девять на Glue. Ещё предстоят COPY и проверка."},
    q2: {"sec": "method", "q": "Почему нельзя заменить Glue одним упоминанием Airflow?", "opts": [["Они всегда стоят одинаково"], ["Расписанию ещё нужно указать, где преобразовать строки", 1], ["Второй путь не проверяет суммы"]], "why": "В нашем втором варианте преобразование выполняет BigQuery. Airflow организует вызовы и зависимости."},
    q3: {"sec": "code", "q": "Что вычислит эта строка для второго пути при семи запусках?", "opts": [["49"], ["147"], ["70", 1]], "why": "Семь раз по семь и ещё 21 за среду на сутки. Постоянная часть добавляется один раз.", "code": "cost = runs * plan[\"units_per_run\"] + plan[\"units_per_day\"]", "lang": "python"},
    q4: {"sec": "method", "q": "Зачем сверять сумму на 12 марта?", "opts": [["Чтобы проверить влияние отмены", 1], ["Чтобы сложить обе суммы в одну"], ["Чтобы измерить скорость сети"]], "why": "Во втором срезе заказ 1017 отменён. Отбор по статусу должен убрать из суммы 2 860 ₽."},
    q5: {"sec": "method", "q": "Что доказало совпадение SQL в SQLite?", "opts": [["Готовность облачных разрешений"], ["Равенство ответов на наших строках", 1], ["Точное время выполнения в BigQuery"]], "why": "Локальные запросы проверяют арифметику и условия. Реальные загрузки и сеть в опыте не участвовали."}
  };
  window.PAGE = {
    id:"de-14-4", short:"DE-14", title:"Одна поставка в AWS и Google Cloud", where:"модуль «Дата инженерия», тема 14 «Облачная инфраструктура и стоимость», страница 14.4",
    aiData:"Исходный файл Parquet содержит шесть строк. У каждого из трёх заказов 8 марта есть по одной записи на две границы среза. До начала 10 марта оплачены все три заказа. До начала 12 марта заказ 1017 на 2 860 ₽ уже отменён. У двух остальных статус оплаты сохранился.",
    scene: {parts, mount, info:"Поставка в двух облаках", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Пусть одна команда уже хранит выгрузки в Amazon S3, а другая ведёт аналитику в BigQuery. Первая предлагает подготовить заказы в AWS Glue. Вторая предлагает запустить загрузку по расписанию в Composer. Чтобы сравнить предложения, выясним, где в каждом случае изменятся данные и кто запустит следующую операцию."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT id, cut_day, COUNT(*) AS copies\nFROM stage_sales\nGROUP BY id, cut_day\nHAVING COUNT(*) > 1"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import json\nimport sqlite3\nfrom pathlib import Path\n\nplans = json.loads(Path(\"routes.json\").read_text(encoding=\"utf-8\"))\n\n\ndef check(plan, runs=1):\n    if plan[\"source\"] != plan[\"warehouse\"]:\n        return \"проверить регион\"\n    if not plan[\"can_read\"]:\n        return \"нет чтения\"\n    minutes = sum(plan[\"minutes\"].values())\n    cost = runs * plan[\"units_per_run\"] + plan[\"units_per_day\"]\n    return minutes, cost, minutes <= 30 and cost <= 100\n\n\ndb = sqlite3.connect(\":memory:\")\ndb.create_function(\"IF\", 3, lambda test, yes, no: yes if test else no)\ndb.execute(\"CREATE TABLE stage_sales(id INT, order_day TEXT, cut_day TEXT,\"\n           \"status TEXT, amount INT)\")\ndb.executemany(\"INSERT INTO stage_sales VALUES (?, '2026-03-08', ?, ?, ?)\", [\n    (1082, \"2026-03-10\", \"paid\", 2040),\n    (1017, \"2026-03-10\", \"paid\", 2860),\n    (1068, \"2026-03-10\", \"paid\", 4460),\n    (1017, \"2026-03-12\", \"cancelled\", 2860),\n    (1082, \"2026-03-12\", \"paid\", 2040),\n    (1068, \"2026-03-12\", \"paid\", 4460),\n])\nfor name, plan in plans.items():\n    sql = Path(plan[\"query\"]).read_text(encoding=\"utf-8\")\n    result = db.execute(sql).fetchall()\n    print(name, result[0], check(plan), check(plan, 24))\n    assert result == [(\"2026-03-08\", \"2026-03-10\", 9360)]\n    assert check(plan)[2] and not check(plan, 24)[2]\n    later = db.execute(sql.replace(\"2026-03-10\", \"2026-03-12\")).fetchone()\n    assert later[-1] == 6500\nprint(check(dict(plans[\"AWS\"], warehouse=\"eu-central-1\")))\nprint(check(dict(plans[\"Google\"], can_read=False)))\ndb.close()", "out": "AWS ('2026-03-08', '2026-03-10', 9360) (22, 10, True) (22, 240, False)\nGoogle ('2026-03-08', '2026-03-10', 9360) (17, 28, True) (17, 189, False)\nпроверить регион\nнет чтения"}}, glossary:{"word1": {"t": "Поставка", "en": "Data delivery", "d": "Передача и обработка партии до публикации проверенного результата."}, "word2": {"t": "Оркестратор", "en": "Orchestrator", "d": "Программа, которая запускает задачи с учётом расписания и зависимостей."}, "word3": {"t": "Промежуточная таблица", "en": "Staging table", "d": "Место для приёма и проверки партии перед публикацией."}, "word4": {"t": "Регион", "en": "Region", "d": "Географическая область размещения облачных ресурсов."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["routes.json", "Два учебных описания поставки с местом хранения, правами, временем и условными расходами."], ["redshift.sql", "Расчёт витрины через CASE для временной таблицы Redshift."], ["bigquery.sql", "Расчёт той же строки через IF в GoogleSQL с выбранным набором данных."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-14-4-cloud-routes.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Одна поставка в AWS и Google Cloud». Задание — Магазин хочет выполнять 11 поставок в сутки. При тех же ставках и последовательных этапах найдите вариант, который одновременно проходит ограничения на длительность и дневные расходы. На сколько ещё запусков хватит остатка? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как изменится решение о размещении». Сравни условия «Раз в день» и «Нет чтения объекта». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Одна поставка в AWS и Google Cloud» есть раздел «Почему короткий путь может оказаться дороже». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
