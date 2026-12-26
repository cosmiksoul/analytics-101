(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Два ответа", "Сотрудник поддержки искал заказы, по которым прошла хотя бы одна оплата. Так в списке оказался и заказ 1017, хотя покупатель его отменил.", "7 событий", "Найти все оплаты", "3 номера", "9 360 ₽"], ["Проверка номера", "В сводке по последнему статусу заказ 1017 отменён. Убираем его сумму из оплаты.", "1017", "paid → cancelled", "2 номера", "6 500 ₽"], ["Источник", "Дадим таблице с событиями имя в проекте. Через него обе ветви отчёта будут обращаться к одному источнику.", "main.status_log", "source", "shop · status_log", "7 строк"], ["Подготовка", "Приводим время и суммы к нужным типам. Число событий остаётся прежним.", "7 строк", "stg_events", "7 событий", "Потерь нет"], ["Последний статус", "Для каждого номера выбираем последнее событие до даты среза. Если мы уже на этом шаге исключим отмены, заказ 1017 снова окажется оплаченным.", "7 событий", "latest", "3 состояния", "2 оплачены"], ["Дневной итог", "Аналитик получает сумму по дате создания. Результат записывается таблицей.", "3 состояния", "daily", "8 марта", "6 500 ₽"], ["Список поддержки", "Вторая ветвь берёт те же три состояния. Оставляем два номера с истинным признаком оплаты.", "3 состояния", "paid_orders", "1068 и 1082", "2 строки"], ["Отдельная сборка", "При выборе дневной модели с предками список поддержки не нужен. Сама таблица источника уже загружена.", "+daily", "2 представления", "1 таблица", "3 модели"]];
  const experiment = ["Какие модели затронет изменение", "Меняйте ссылку или точку выбора. Следите отдельно за входами, конечными моделями и возможностью выполнить граф.", ["Узел", "Читает", "Результат"], [["Выбрать +daily", [["stg_events", "Источник", "Входит"], ["latest", "stg_events", "Входит"], ["daily", "latest", "Входит"], ["paid_orders", "latest", "Вне выбора"]], "3 модели", "Знак слева ведёт от итоговой таблицы к её входам. Источник уже загружен."], ["Выбрать latest+", [["latest", "stg_events", "Входит"], ["daily", "latest", "Входит"], ["paid_orders", "latest", "Входит"]], "Обе витрины", "Знак справа добавил оба результата. Для запуска нужно уже существующее представление stg_events."], ["Обойти latest", [["paid_orders", "stg_events", "Нет is_paid"], ["daily", "latest", "Без изменений"]], "Список не соберётся", "У входных событий нет поля is_paid. Простая замена ссылки не переносит правило определения последнего статуса."], ["Замкнуть граф", [["latest", "daily", "Ждёт daily"], ["daily", "latest", "Ждёт latest"]], "Цикл", "Для двух моделей нельзя определить, какую создать первой."]]];
  const parts = [{"n": "01", "name": "Расхождение", "s": [0, 1]}, {"n": "02", "name": "Разбор", "s": [2, 3]}, {"n": "03", "name": "Ветви", "s": [4, 5]}, {"n": "04", "name": "Сборка", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, violet, gold, red, dim, txt, appear, table, graph}) => {
    const selected=k===7;
    if(k<2) return table([['Заказ','Была оплата','В итог'],
      ['1017','да',[k?'0':'2 860',k?red:gold]],['1068','да',['4 460',mint]],['1082','да',['2 040',mint]]],[96,140,124],16,46)+
      appear(txt(200,233,f[5],28,k?mint:gold));
    return graph([[200,25,'status_log',149,selected?dim:blue],[200,92,'stg_events',149,k>=3?mint:dim],
      [200,157,'latest',128,k>=4?mint:dim],[97,232,'daily',139,k>=5?mint:dim],
      [302,232,'paid_orders',161,k===6?violet:dim]],
      [[0,1,k>=3&&!selected?blue:null],[1,2,k>=4?mint:null],[2,3,k>=5?mint:null],[2,4,k===6?violet:null]])+
      txt(334,93,'7 строк',15,dim,84)+txt(329,157,'3 заказа',15,dim,91);
  });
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
 title:"Какие модели dbt соберёт по ссылкам",
 hint:"Выберите latest с читателями и добавьте отчёт об отменах. Затем замкните ссылку на daily и найдите препятствие для сборки.",
 controls:[
  ["model","Начальная модель","daily",[["stg_events","stg_events"],["latest","latest"],["daily","daily"],["paid_orders","paid_orders"]]],
  ["path","Куда идти по связям","up",[["up","К входам"],["down","К читателям"],["only","Только узел"]]],
  ["cancel","Добавить cancelled_orders",false],
  ["cycle","В latest сослаться ещё и на daily",false]
 ],
 render(v,u){
  const g={stg_events:[],latest:["stg_events"],daily:["latest"],paid_orders:["latest"]};
  if(v.cancel)g.cancelled_orders=["latest"];
  if(v.cycle)g.latest.push("daily");
  const nodes=Object.keys(g),out=Object.fromEntries(nodes.map(k=>[k,nodes.filter(t=>g[t].includes(k))]));
  const chosen=new Set([v.model]);
  for(const k of chosen)for(const j of (v.path==="up"?g[k]:v.path==="down"?out[k]:[]))chosen.add(j);
  const order=[];
  while(order.length<nodes.length){
   const next=nodes.find(k=>!order.includes(k)&&g[k].every(x=>order.includes(x)));
   if(!next)break;
   order.push(next);
  }
  const cycle=order.length<nodes.length;
  const sel=(v.path==="up"?"+":"")+v.model+(v.path==="down"?"+":"");
  const missed=[...chosen].flatMap(k=>g[k]).filter(k=>!chosen.has(k));
  const coords={stg_events:[140,17],latest:[140,74],daily:[41,142],paid_orders:[134,142],cancelled_orders:[221,201]};
  const color=k=>cycle&&["latest","daily"].includes(k)?"#b63825":chosen.has(k)?"#19847d":"#737b81";
  const links=nodes.flatMap(k=>g[k].map(a=>{
   const [x,y]=coords[a],[xx,yy]=coords[k];
   return '<path d="'+(a==="daily"?"M17 129 Q -4 55 86 74 l-7 -5 m7 5 l-7 5":(k==="cancelled_orders"?"M160 88 L221 114 V186 l-4 -5 m4 5 l4 -5":"M"+x+" "+(y+14)+" L"+xx+" "+(yy-19)+" v4 l-4 -5 m4 5 l4 -5"))+'" fill="none" stroke="'+color(k)+'" stroke-width="1.8"/>';
  })).join("");
  const diagram='<svg style="max-width:370px;width:100%;display:block;margin:auto" role="img" aria-label="Зависимости моделей, состав выбора указан ниже" viewBox="0 0 284 222">'+links+nodes.map(k=>{
   const [x,y]=coords[k],w=k==="daily"?62:k==="cancelled_orders"?120:104;
   return '<rect x="'+(x-w/2)+'" y="'+(y-13)+'" width="'+w+'" height="26" rx="6" fill="'+color(k)+'" fill-opacity=".14" stroke="'+color(k)+'"/><text fill="var(--ink)" x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="11" font-family="monospace">'+k+'</text>';
  }).join("")+'</svg>';
  return {result:cycle?"Цикл · сборка остановлена":"Моделей в выборе "+chosen.size+" · "+sel,
   tone:cycle?"bad":missed.length?"warn":"ok",
   why:cycle?"Стрелки latest → daily и daily → latest образуют цикл. Нужно убрать одну из зависимостей.":missed.length?"Вне выбора остался вход "+[...new Set(missed)].join(", ")+". Он должен быть готов в базе.":"Выбраны все нужные модели. Исходная таблица status_log загружена отдельно.",
   view:u.code("dbt build --select \""+sel+"\"")+
   diagram+u.table(["Модель","Читает"],nodes.map(k=>[k,g[k].join(", ")||"status_log"]),nodes.flatMap((k,i)=>chosen.has(k)?[i]:[]) )};
 },
 tests:[[{},"Моделей в выборе 3"],[{model:"latest",path:"down",cancel:true},"выборе 4"],[{model:"latest",cancel:true},"выборе 2"],[{path:"only"},"выборе 1"],[{cycle:true},"Цикл"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Модели daily и paid_orders независимо друг от друга читают latest. Почему при сборке daily со всеми её источниками не выбрана paid_orders?", "opts": [["Это другая ветвь от latest", 1], ["Она входит в daily"], ["Её запускают до чтения latest"]], "why": "Модель daily зависит от latest. У paid_orders тот же источник, но сама она не участвует в расчёте daily."},
    q2: {"sec": "code", "q": "Какую связь между моделями dbt создаст эта строка в запросе daily?", "opts": [["latest зависит от daily"], ["daily зависит от latest", 1], ["daily и latest независимы"]], "why": "dbt подставляет имя объекта и узнаёт зависимость. Само выражение не копирует данные.", "code": "from {{ ref('latest') }}", "lang": "sql"},
    q3: {"sec": "method", "q": "Заказы на 2 040, 4 460 и 2 860 ₽ оплатили, затем последний отменили. Какой итог получится, если оставить только paid до выбора последнего события по заказу?", "opts": [["4 900 ₽"], ["6 500 ₽"], ["9 360 ₽", 1]], "why": "Отмена 1017 исчезнет до выбора состояния. Все три номера успели получить paid."},
    q4: {"sec": "method", "q": "Обычное представление создали за долю секунды. Почему отчёт по нему всё же может открываться долго?", "opts": [["Вычисления начинаются при чтении", 1], ["База сохранила лишь первую строку"], ["Каждое чтение пересоздаёт представление"]], "why": "При создании представления база сохраняет определение запроса. Сколько времени займёт сам запрос, станет ясно, когда кто-нибудь обратится к представлению."},
    q5: {"sec": "method", "q": "Дневной итог сохранён в таблице, список оплат — в представлении. Оба используют один источник. Когда при следующем чтении обновится только список?", "opts": [["После отмены таблицу обновили"], ["Отмена поступила уже после сборки таблицы", 1], ["Таблицу пересобрали без новых событий"]], "why": "Представление читает изменившийся источник, а сохранённая таблица дождётся новой сборки."},
    q6: {"sec": "method", "q": "Модель продаж запрашивает даты из календаря, а календарь строится по модели продаж. Как разорвать цикл?", "opts": [["Сначала запустить модель продаж"], ["Выполнить модели в два прохода"], ["Вынести даты в независимую модель", 1]], "why": "С независимым календарём сначала можно получить даты, затем рассчитать продажи. Пока модели ссылаются друг на друга, у графа нет первого шага."}
  };
  window.PAGE = {
    id:"de-7-1", short:"DE-07", title:"Граф зависимостей моделей", where:"модуль «Дата инженерия», тема 07 «Витрины на SQL и dbt», страница 7.1",
    aiData:"Семь событий описывают три покупки 8 марта. К началу 12 марта у 1082 последнее событие — оплата 2 040 ₽, у 1068 — оплата 4 460 ₽. У 1017 после оплаты была отмена. Для упражнения мы добавили к строкам журнала дату создания и сумму из таблицы заказов. Они повторяются в каждом событии. Складывать их на этом уровне нельзя.",
    scene: {parts, mount, info:"Граф моделей dbt",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Сотрудник поддержки искал заказы, у которых хотя бы раз встречался статус paid. Аналитика интересовало, какие заказы оставались оплаченными на начало 12 марта. Покупатель успел и оплатить заказ 1017, и отменить его. Отсюда и разница в 2 860 ₽."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "select cast(changed_at as timestamp) as changed_at,\n       trim(status) as status\nfrom {{ source('shop', 'status_log') }}"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "select order_id, created_day, amount, status,\n       status = 'paid' as is_paid\nfrom ranked where pos = 1"}, "sample3": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install -r requirements.txt\npython project.py\ncd shop_71\ndbt seed --profiles-dir .\ndbt build --profiles-dir . --select \"+daily\"\ndbt build --profiles-dir . --select \"latest+\""}, "sample4": {"title": "Фрагмент на Python", "lang": "python", "code": "import duckdb\ncon = duckdb.connect(\"shop.duckdb\", read_only=True)\nprint(con.sql(\"from daily\").fetchall())\nprint(con.sql(\"from paid_orders order by order_id\").fetchall())\ncon.close()"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from graphlib import TopologicalSorter, CycleError\n\nparents = {\n    \"stg_events\": [],\n    \"latest\": [\"stg_events\"],\n    \"daily\": [\"latest\"],\n    \"paid_orders\": [\"latest\"],\n}\n\ndef branch(start, edges):\n    found = {start}\n    todo = [start]\n    while todo:\n        for node in edges[todo.pop()]:\n            if node not in found:\n                found.add(node)\n                todo.append(node)\n    order = TopologicalSorter(parents).static_order()\n    return [node for node in order if node in found]\n\nchildren = {n: [] for n in parents}\nfor name, inputs in parents.items():\n    for item in inputs:\n        children[item].append(name)\n\ndaily = branch(\"daily\", parents)\nlatest = branch(\"latest\", children)\nprint(\"+daily\", daily)\nprint(\"latest+\", latest)\nassert daily == [\"stg_events\", \"latest\", \"daily\"]\nassert set(latest) == {\"latest\", \"daily\", \"paid_orders\"}\n\nparents[\"latest\"].append(\"daily\")\ntry:\n    list(TopologicalSorter(parents).static_order())\nexcept CycleError:\n    print(\"cycle: latest -> daily -> latest\")\nelse:\n    raise AssertionError(\"cycle missed\")", "out": "+daily ['stg_events', 'latest', 'daily']\nlatest+ ['latest', 'daily', 'paid_orders']\ncycle: latest -> daily -> latest"}}, glossary:{"word1": {"t": "Модель", "en": "Model", "d": "В этом проекте именованный SQL-запрос dbt с настройками его сборки."}, "word2": {"t": "Граф зависимостей", "en": "Dependency graph", "d": "Набор объектов со стрелками, показывающими, чей результат требуется для вычисления следующего."}, "word3": {"t": "Материализация", "en": "Materialization", "d": "Способ, которым dbt создаёт или обновляет объект в базе."}, "word4": {"t": "Цикл", "en": "Cycle", "d": "Цепочка зависимостей, которая возвращается к исходному узлу."}, "word5": {"t": "Адаптер", "en": "Adapter", "d": "Компонент dbt, отвечающий за работу с конкретным движком базы."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.py", "Создаёт папку shop_71 с проектом dbt и учебными данными"], ["requirements.txt", "Проверенные версии для Python 3.11"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-7-1-dbt-graph.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Граф зависимостей моделей». Задание — Допустим, из paid_orders читает ещё одна модель receipt_export. Она готовит выгрузку для кассы. Сколько моделей войдёт в +receipt_export? Понадобятся ли daily и cancelled_orders? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какие модели затронет изменение». Сравни условия «Выбрать +daily» и «Замкнуть граф». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Граф зависимостей моделей» есть раздел «Как появляется цикл». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
