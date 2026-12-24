(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Один чек", "В заголовке заказа находится сумма за оба товара. Она принадлежит всему номеру 1068.", "1068", "Чек", "4 460 ₽", "1 заказ"], ["Две позиции", "В строках чека видны плед и наволочка. Их можно раздельно отнести к товарам.", "1068", "Коды 3 и 4", "3 340 и 1 120 ₽", "2 позиции"], ["Повтор суммы", "Соединение переносит сумму заголовка в обе строки. Если сложить её, чек удвоится.", "4 460 ₽", "2 совпадения", "8 920 ₽", "Лишние 4 460 ₽"], ["Выбор меры", "Для товаров считаем количество, умноженное на цену продажи. Первоначальный итог восстанавливается.", "Плед и наволочка", "Сумма позиций", "4 460 ₽", "Расхождение 0 ₽"], ["Акция", "Кассир применяет одну скидку ко всему чеку. Её нельзя вычесть целиком из каждой позиции.", "4 460 ₽", "Минус 100 ₽", "4 360 ₽", "Одна скидка"], ["Доля пледа", "Считаем долю первой позиции в копейках и отбрасываем дробную часть.", "334 000 коп.", "Минус 7 488 коп.", "326 512 коп.", "3 265,12 ₽"], ["Доля наволочки", "Второй позиции достаётся весь оставшийся вычет. Сумма скидок точно равна ста рублям.", "112 000 коп.", "Минус 2 512 коп.", "109 488 коп.", "1 094,88 ₽"], ["Сверка", "Складываем два остатка. Прибавляем лампу и вазу по старым ценам.", "4 360 ₽", "Плюс 4 900 ₽", "9 260 ₽", "3 чека"]];
  const experiment = ["Что сложить после соединения", "Выберите поле суммы и уровень группировки. Найдите, в каком месте возникла разница с кассой.", ["Группа", "Строк", "Сумма, ₽"], [["По заказам", [["1082", "1", "2 040"], ["1017", "1", "2 860"], ["1068", "1", "4 460"]], "9 360 ₽", "У каждого заголовка одна сумма. Это контроль до учебной акции."], ["По товарам с суммой чека", [["Ваза", "1", "2 040"], ["Лампа", "1", "2 860"], ["Плед", "1", "4 460"], ["Наволочка", "1", "4 460"]], "13 820 ₽", "Сумма 1068 посчитана дважды. Перенос обеих строк в категорию «текстиль» ошибку не исправит."], ["По категориям до скидки", [["Декор", "1", "2 040"], ["Свет", "1", "2 860"], ["Текстиль", "2", "4 460"]], "9 360 ₽", "Стоимость позиций по отдельности сохраняет кассовый итог."], ["По категориям со скидкой", [["Декор", "1", "2 040"], ["Свет", "1", "2 860"], ["Текстиль", "2", "4 360"]], "9 260 ₽", "Обе позиции со скидкой относятся к текстилю. Две доли вместе уменьшают итог ровно на 100 ₽."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "6.2";
  const parts = [{"n": "01", "name": "Чек", "s": [0, 1]}, {"n": "02", "name": "Позиции", "s": [2, 3]}, {"n": "03", "name": "Скидка", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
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
 title:"Что именно вы сложили в чеке",
 hint:"Возьмите две наволочки и скидку 100 ₽. Найдите поле, которое даст кассовую сумму, и проверьте распределение копеек.",
 controls:[
  ["measure","Поле для суммирования","header",[["header","Заголовок"],["gross","Стоимость товаров"],["net","После скидки"]]],
  ["qty","Наволочек",1,1,5,1,"шт."],
  ["discount","Скидка на чек",100,0,600,25,"₽"]
 ],
 render(v,u){
  const a=334000,b=112000*v.qty,d=v.discount*100,check=a+b-d;
  const da=Math.floor(d*a/(a+b)),db=d-da,net=[a-da,b-db];
  const rows={header:[check,check],gross:[a,b],net}[v.measure];
  const sum=rows[0]+rows[1],diff=sum-check;
  const money=n=>u.num(n/100,n%100?2:0)+" ₽";
  return {result:"В запросе "+money(sum)+" · лишних "+money(diff),tone:diff?"bad":"ok",
   why:(v.measure==="header"?"В обеих строках повторился итог чека.":v.measure==="gross"?(d?"Сложили товары до вычета общей скидки.":"При нулевой скидке стоимость товаров совпадает с оплатой."):"Две вычтенные доли в сумме дают "+money(d)+".")+" В чеке 2 позиции, всего "+(v.qty+1)+" шт.",
   view:u.stats([["К оплате",money(check)],["Скидка",money(d)]])+
    u.table(["Позиция","Скидка","В запросе"],[["Плед × 1",money(da),money(rows[0])],["Наволочка × "+v.qty,money(db),money(rows[1])]])+
    u.stack([["Плед, коп.",net[0],"teal"],["Наволочки, коп.",net[1],"blue"]])};
 },
 tests:[[{},"8720 ₽ · лишних 4360"],[{qty:2},"10960 ₽ · лишних 5480"],[{qty:2,measure:"net"},"5480 ₽ · лишних 0"],[{measure:"gross",discount:350},"4460 ₽ · лишних 350"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Где в сцене появились лишние 4 460 ₽?", "opts": [["При сортировке товаров"], ["При сложении суммы чека по позициям", 1], ["При применении акции"]], "why": "Заголовок повторяется по числу позиций. Акцию применили позже, а перестановка строк сумму не меняет."},
    q2: {"sec": "code", "q": "Что вернёт выражение для двух отдельных чеков по 2 040 ₽?", "opts": [["2 040 ₽", 1], ["4 080 ₽"], ["Ноль"]], "why": "DISTINCT различает значения суммы. Чтобы сохранить оба чека, нужно различать их номера.", "code": "sum(distinct amount)", "lang": "python"},
    q3: {"sec": "method", "q": "Какой ключ описывает строку lines в нашей базе?", "opts": [["Категория"], ["Код товара"], ["Номер заказа и код товара", 1]], "why": "Товар может продаваться многократно. Пара полей по условию уникальна, категория объединяет разные товары."},
    q4: {"sec": "method", "q": "Как проверить скидку при разнесении по позициям?", "opts": [["Сравнить количество клиентов"], ["Сложить скидки в каждом чеке и сверить с кассой", 1], ["Пересчитать сегодняшние цены"]], "why": "Проверяем сохранение конкретной суммы заказа. Клиенты и новая цена ничего не говорят о распределении."},
    q5: {"sec": "method", "q": "Сколько заказов дал один чек с вазой и пледом при подсчёте по всему магазину?", "opts": [["Один", 1], ["Два"], ["Зависит от общей цены"]], "why": "В двух категориях виден один и тот же номер. На уровне магазина он считается один раз."}
  };
  window.PAGE = {
    id:"de-6-2", short:"DE-06", title:"Факты, измерения и цена ошибки", where:"модуль «Дата инженерия», тема 06 «Хранилище и история заказов», страница 6.2",
    aiData:"Возьмём уже оплаченные к началу 10 марта заказы. В базе `shop` заказ 1082 содержит вазу на 2 040 ₽, заказ 1017 — лампу на 2 860 ₽. В 1068 лежат плед на 3 340 ₽ и наволочка на 1 120 ₽. Все четыре товара куплены по одной штуке. Проверочная сумма равна 9 360 ₽.",
    scene: {parts, mount, info:"Факты и измерения", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Покупатель взял плед и наволочку. В журнале заказов у него один номер 1068 и одна сумма 4 460 ₽. В списке товаров под тем же номером стоят две цены. То, что именно описывает одна строка таблицы, инженеры называют её зерном [1]."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\npragma foreign_keys=on;\ncreate table products(pid integer primary key, category text);\ninsert into products values (31,'decor'),(25,'light'),(3,'textile'),(4,'textile');\ncreate table days(day text primary key, weekday text);\ninsert into days values ('2026-03-08','Sun');\ncreate table orders(order_id integer primary key, amount int);\ninsert into orders values (1082,2040),(1017,2860),(1068,4460);\ncreate table lines(order_id int, pid int references products,\n day text references days, qty int, price int, primary key(order_id,pid));\ninsert into lines values\n (1082,31,'2026-03-08',1,2040),(1017,25,'2026-03-08',1,2860),\n (1068,3,'2026-03-08',1,3340),(1068,4,'2026-03-08',1,1120);\n\"\"\")\ndef scalar(sql):\n    return db.execute(sql).fetchone()[0]\n\nchecks = scalar(\"select sum(amount) from orders\")\nrepeated = scalar(\"select sum(amount) from orders join lines using(order_id)\")\nprint(checks, repeated)\nassert (checks, repeated) == (9360, 13820)\nassert not db.execute(\"\"\"\n    select order_id from orders left join lines using(order_id)\n    group by order_id having coalesce(sum(qty*price),0) <> amount\n\"\"\").fetchall()\ngroups = list(db.execute(\"\"\"\n    select weekday, category, sum(qty*price) from lines\n    join products using(pid) join days using(day)\n    group by weekday,category order by category\n\"\"\"))\nfor row in groups:\n    print(*row)\nassert sum(r[2] for r in groups) == checks\n\na, b = [r[0] * 100 for r in db.execute(\n    \"select qty*price from lines where order_id=1068 order by pid\")]\ndiscount = 10000\nassert a + b > 0\nfirst = discount * a // (a + b)\nnet = (a - first, b - (discount - first))\nprint(*net, checks * 100 - discount)\nassert net == (326512, 109488) and sum(net) == a + b - discount", "out": "9360 13820\nSun decor 2040\nSun light 2860\nSun textile 4460\n326512 109488 926000"}}, glossary:{"word1": {"t": "Зерно", "en": "Grain", "d": "Точное описание того, чему соответствует одна запись."}, "word2": {"t": "Таблица фактов", "en": "Fact table", "d": "Таблица наблюдений на заданном уровне детализации."}, "word3": {"t": "Измерение", "en": "Dimension", "d": "Описание объектов или обстоятельств, по которым группируют наблюдения."}, "word4": {"t": "Звезда", "en": "Star schema", "d": "Модель, в которой таблица фактов связана со справочниками измерений."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-6-2-facts-dimensions.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Факты, измерения и цена ошибки». Задание — Добавьте отдельный чек 1200 на такую же вазу по 2 040 ₽. До скидок вычислите сумму заголовков, сумму заголовков после соединения с позициями и сумму разных значений чеков. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что сложить после соединения». Сравни условия «По заказам» и «По категориям со скидкой». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Факты, измерения и цена ошибки» есть раздел «Какой вопрос останется без ответа». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
