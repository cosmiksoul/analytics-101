(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Цена без скидки", "В чеке 1068 осталась наволочка по полной цене. Сегодня в каталоге такая же цена.", "Заказ 1068", "Товар 4", "Продано за 1 120 ₽", "1 120 ₽"], ["Покупка по купону", "Во втором чеке тот же артикул. Касса применила скидку только к этой продаже.", "Заказ 9001", "Скидка 220 ₽", "Продано за 900 ₽", "2 020 ₽ за обе"], ["Новая цена", "Магазин поменял цену одной карточки. По коду 4 теперь найдём новое предложение.", "Товар 4", "1 120 → 1 290", "Каталог сегодня", "1 290 ₽"], ["Пересчёт по каталогу", "Умножим новую цену на две покупки. Такую сумму не подтверждают чеки покупателей.", "2 наволочки", "2 × 1 290", "2 580 ₽", "Лишние 560 ₽"], ["Цена сделки", "Вернём обе цены в строки позиций. По одному коду товара нельзя восстановить скидку.", "1068 и 9001", "1 120 + 900", "2 020 ₽", "Разница 0 ₽"], ["Название категории", "У двух строк один номер категории. Новое название можно записать по этому номеру один раз.", "Категория 7", "Переименование", "Домашний текстиль", "1 правка"], ["Соединение", "Обе позиции ссылаются на товар 4. Его ссылка ведёт в одну строку категории 7.", "Два чека", "4 → 7", "Домашний текстиль", "2 совпадения"], ["Проверка ссылки", "Попытаемся добавить позицию заказа, которого нет. База проверяет номер при записи и отклоняет строку.", "Позиция 9999 · 1", "Поиск заказа 9999", "Заказ отсутствует", "Осталось 2 строки"]];
  const experiment = ["Что изменит переименование", "Поменяйте место хранения названия и цены продажи. В каталоге цена выросла до 1 290 ₽. Покупателям повторно ничего не выставляли.", ["Чек", "Категория", "Цена, ₽"], [["Оба поля из каталога", [["1068", "Домашний текстиль", "1 290"], ["9001", "Домашний текстиль", "1 290"]], "2 580 ₽", "Название едино, но потеряны прежняя цена и скидка. Итог выше на 560 ₽."], ["Правка первой копии", [["1068", "Домашний текстиль", "1 120"], ["9001", "Текстиль", "900"]], "2 020 ₽ и две группы", "Цены сохранены. Из-за частичной правки у одной категории в отчёте два названия."], ["Цена из позиции", [["1068", "Домашний текстиль", "1 120"], ["9001", "Домашний текстиль", "900"]], "2 020 ₽ и одна группа", "Одна запись в справочнике определяет имя группы для обеих покупок. Цены каждой сделки сохранены."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "3.2";
  const parts = [{"n": "01", "name": "Покупки", "s": [0, 1]}, {"n": "02", "name": "Каталог", "s": [2, 3]}, {"n": "03", "name": "Зависимости", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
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
 title:"Можно ли переоценить старый чек",
 hint:"Проверьте отдельно сумму чеков и число групп. Найдите цену, при которой итог по каталогу совпадёт с кассой, хотя оба чека посчитаны неверно.",
 controls:[
  ["price","Текущий ценник",1290,800,1500,10,"₽"],
  ["coupon","Купон второй покупки",220,0,500,20,"₽"],
  ["source","Цена в отчёте","catalog",[["catalog","Из каталога"],["receipt","Из позиции"]]],
  ["label","Переименование категории","ref",[["ref","В справочнике"],["one","В первой копии"],["old","Оставить обе копии"]]]
 ],
 render(v,u){
  const actual=[1120,1120-v.coupon];
  const used=actual.map(a=>v.source==="receipt"?a:v.price);
  const names=actual.map((a,i)=>v.label==="ref"||v.label==="one"&&i===0?"Домашний текстиль":"Текстиль");
  const delta=used.map((a,i)=>a-actual[i]);
  const wrong=delta.filter(x=>x!==0).length, groups=new Set(names).size, total=used[0]+used[1], diff=delta[0]+delta[1];
  const notes=names.filter(x=>x==="Текстиль").length;
  return {
   result:u.num(total)+" ₽ в отчёте. Ошибок в ценах "+wrong+", старых подписей "+notes,
   why:(wrong&&diff===0?"Отклонения по чекам взаимно погасились. Проверьте суммы по номерам отдельно.":wrong?"Разница с кассой равна "+u.num(diff)+" ₽. У каждой сделки сохранена своя цена.":"Суммы обеих позиций совпадают с кассой.")+" "+(groups>1?"Одна категория разбита на две группы.":notes?"Название едино, но обе подписи устарели.":"Используется одно новое название."),
   view:u.table(["Чек","Касса, ₽","Отчёт, ₽","Разница"],actual.map((x,i)=>[[1068,9001][i],u.num(x),u.num(used[i]),u.num(delta[i])]),delta.flatMap((d,i)=>d?[i]:[]))+
     u.bars([...new Set(names)].map(n=>[n,used.reduce((a,x,i)=>a+(names[i]===n?x:0),0),n==="Текстиль"?"gold":"teal"])),
   tone:wrong?"bad":notes?"warn":"ok"
  };
 },
 tests:[[{},"2580"],[{price:1400,coupon:300},"2800"],[{price:1400,coupon:300,source:"receipt"},"1940"],[{label:"one"},"старых подписей 1"],[{price:1010},"2020 ₽ в отчёте. Ошибок в ценах 2"],[{source:"receipt",label:"old"},"старых подписей 2"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене появились лишние 560 ₽?", "opts": [["Касса дважды провела купон"], ["К обеим покупкам применили цену 1 290 ₽", 1], ["У заказа 1068 потеряли дату"]], "why": "Вместо 1 120 и 900 взяли две новые цены. Изменение даты или повтор скидки такой разницы не объяснит."},
    q2: {"sec": "method", "q": "По каким полям однозначно определяется цена продажи sale_price?", "opts": [["Артикул товара"], ["Номер категории"], ["Номер заказа вместе с номером позиции", 1]], "why": "Цена продажи зависит от конкретной сделки. Один товар из одной категории продавали по разным ценам."},
    q3: {"sec": "code", "q": "Что произойдёт при вставке второй карточки с тем же P04 и другим id?", "opts": [["Сработает UNIQUE", 1], ["Артикул обновится у старой карточки"], ["Вставка автоматически поменяет код"]], "why": "Другой id проходит проверку первичного ключа. Повтор артикула запрещён отдельно, INSERT не переименует существующий товар.", "code": "sku TEXT NOT NULL UNIQUE", "lang": "python"},
    q4: {"sec": "method", "q": "Какое поле зависит только от части ключа позиции в исходном файле?", "opts": [["Количество штук"], ["Дата заказа", 1], ["Скидка конкретной позиции"]], "why": "По номеру заказа уже известна его дата. Количество и скидка могут различаться внутри заказа."},
    q5: {"sec": "method", "q": "Можно ли при проверке ссылок добавить позицию к заказу 9999, которого ещё нет?", "opts": [["Да, если цена положительна"], ["Да, если товар уже есть"], ["Нет, нарушится ссылка на заказ", 1]], "why": "Условие на цену и наличие товара проверяются независимо. В показанной схеме соответствующий заказ нужен в момент вставки."},
    q6: {"sec": "method", "q": "Требуется восстановить старое название категории после двух переименований. Что поможет?", "opts": [["История названий с периодами действия", 1], ["Только текущий номер категории"], ["Уникальность артикула"]], "why": "Номер и артикул помогают найти сегодняшнюю карточку. Для прежней подписи нужна сохранённая версия."}
  };
  window.PAGE = {
    id:"de-3-2", short:"DE-03", title:"Ключи, зависимости и нормализация", where:"модуль «Дата инженерия», тема 03 «Как устроена база магазина», страница 3.2",
    aiData:"Представьте файл, в котором рядом с каждой позицией хранятся дата заказа, код товара, артикул, номер и название категории, текущая цена каталога и цена продажи. Артикул — короткий код, по которому сотрудники находят карточку товара. В нашем магазине этот код уникален.",
    scene: {parts, mount, info:"Цена в чеке", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Менеджер просит выгрузить прошлые продажи по сегодняшним названиям категорий. У двух покупок одного товара в выгрузке должны совпасть названия, даже если товар успели переименовать. Что будет с ценами в той же выгрузке, если все сведения о товаре брать из его сегодняшней карточки?"},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "WITH old_lines(category_id, name) AS (\n    VALUES (7, 'Текстиль'), (7, 'Домашний текстиль'),\n           (9, 'Декор'), (9, 'Декор')\n)\nSELECT category_id, COUNT(*) AS receipts,\n       COUNT(DISTINCT name) AS names\nFROM old_lines\nGROUP BY category_id\nHAVING COUNT(DISTINCT name) > 1"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from pathlib import Path\nimport sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"PRAGMA foreign_keys = ON\")\ndb.executescript(Path(\"schema.sql\").read_text(encoding=\"utf-8\"))\n\ndef prices():\n    return db.execute(\"\"\"\n        SELECT l.order_id, c.name, p.list_price, l.sale_price\n        FROM lines l JOIN products p ON l.product_id=p.id\n        JOIN categories c ON p.category_id=c.id\n        ORDER BY l.order_id\n    \"\"\").fetchall()\n\nprint(\"До:\", prices())\ndb.execute(\"UPDATE products SET list_price=1290 WHERE id=4\")\ndb.execute(\"UPDATE categories SET name='Домашний текстиль' WHERE id=7\")\ndb.commit()\nprint(\"После:\", prices())\nassert [(r[2], r[3]) for r in prices()] == [(1290, 1120), (1290, 900)]\n\ntests = [\n    (\"позиция\", \"INSERT INTO lines VALUES (1068,1,4,1,900)\"),\n    (\"артикул\", \"INSERT INTO products VALUES (9,'P04',7,1200)\"),\n    (\"заказ\", \"INSERT INTO lines VALUES (9999,1,4,1,900)\"),\n]\nfor label, sql in tests:\n    try:\n        db.execute(sql)\n    except sqlite3.IntegrityError:\n        db.rollback()\n        print(\"Отказ:\", label)\n    else:\n        raise AssertionError(label)\nassert len(prices()) == 2", "out": "До: [(1068, 'Текстиль', 1120, 1120), (9001, 'Текстиль', 1120, 900)]\nПосле: [(1068, 'Домашний текстиль', 1290, 1120), (9001, 'Домашний текстиль', 1290, 900)]\nОтказ: позиция\nОтказ: артикул\nОтказ: заказ"}}, glossary:{"word1": {"t": "Функциональная зависимость", "en": "Functional dependency", "d": "Если определяющие поля совпадают, зависимое значение тоже должно совпадать."}, "word2": {"t": "Аномалия обновления", "en": "Update anomaly", "d": "Расхождение между копиями факта, когда изменились лишь некоторые из них."}, "word3": {"t": "Нормализация", "en": "Normalization", "d": "Проектирование таблиц с учётом зависимостей полей для уменьшения избыточности и ошибок обновления."}, "word4": {"t": "Первичный ключ", "en": "Primary key", "d": "Выбранный ключ таблицы. Его поля обязательны и вместе уникальны."}, "word5": {"t": "Внешний ключ", "en": "Foreign key", "d": "Ограничение, которое проверяет существование записи по ссылке."}, "word6": {"t": "Артикул", "en": "SKU", "d": "Идентификатор товарной позиции в системе магазина."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["schema.sql", "Схема заказов, позиций и каталога с двумя покупками"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-3-2-sale-price.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Ключи, зависимости и нормализация». Задание — В списке испытаний замените третью вставку на `(9001,2,88,1,700)`. Назовите нарушенную связь. Затем добавьте в словарь товаров код 88 с артикулом `P88`, категорией 7 и ценой 700 ₽. Как превратить эту же попытку в проверку успешной вставки? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что изменит переименование». Сравни условия «Оба поля из каталога» и «Цена из позиции». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Ключи, зависимости и нормализация» есть раздел «Если менеджеру нужна прежняя категория». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
