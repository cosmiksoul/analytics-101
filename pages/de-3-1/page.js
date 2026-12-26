(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Что видит покупатель", "Плед и наволочка попали в один заказ. За оба товара покупатель заплатит одной суммой.", "Плед и наволочка", "Оформить заказ", "Чек 1068", "4 460 ₽"], ["Что видит склад", "Сотруднику нужны коды обоих товаров. В заказе будет две позиции по одной штуке.", "Чек 1068", "Разобрать по товарам", "Коды 3 и 4", "2 позиции"], ["Общие поля", "Запишем дату и сумму один раз. По номеру 1068 находим всю покупку.", "8 марта, 4 460 ₽", "Запись в orders", "Заказ 1068", "1 строка"], ["Номера внутри чека", "Обе строки ссылаются на 1068. Номер позиции различает их внутри этого заказа.", "Заказ 1068", "Запись в lines", "1068 · 1 и 1068 · 2", "2 строки"], ["Первая пара", "Соединяем по номеру заказа. Рядом с пледом видны его цена и сумма всего чека.", "1068 · 1", "1 × 3 340 ₽", "Плед за 3 340 ₽", "Чек 4 460 ₽"], ["Вторая пара", "У наволочки тот же номер заказа. Сумма чека появляется ещё раз.", "1068 · 2", "1 × 1 120 ₽", "Наволочка за 1 120 ₽", "Чек 4 460 ₽"], ["Двойной счёт", "Сложим суммы заказа в двух строках. Один номер дал вклад за две покупки.", "Две строки 1068", "4 460 + 4 460", "8 920 ₽", "Лишние 4 460 ₽"], ["Сверка позиций", "Теперь сложим стоимости позиций. Получим сумму, которую видел покупатель.", "Плед и наволочка", "3 340 + 1 120", "4 460 ₽", "Расхождение 0 ₽"]];
  const experiment = ["Как записать вторую наволочку", "К исходной покупке добавили ещё одну наволочку за 900 ₽. Касса объявила итог 5 360 ₽. Выберите место для цены и количества и проверьте, сохранились ли условия продажи.", ["Товар", "Штук × цена", "Сумма, ₽"], [["Цена в позиции", [["Плед", "1 × 3 340", "3 340"], ["Наволочка", "1 × 1 120", "1 120"], ["Наволочка", "1 × 900", "900"]], "5 360 ₽", "У каждой позиции своя цена. Видно, какую наволочку продали по купону."], ["Цена в каталоге", [["Плед", "1 × 3 340", "3 340"], ["Наволочка", "2 × 1 120", "2 240"]], "5 580 ₽", "По одному коду нашли одну цену. Скидка 220 ₽ исчезла."], ["Количество из заказа", [["Плед", "3 × 3 340", "10 020"], ["Наволочка", "3 × 1 120", "3 360"], ["Наволочка", "3 × 900", "2 700"]], "16 080 ₽", "Вместо количества конкретного товара каждой позиции присвоили общее число штук в заказе. Итог вырос втрое."]]];
  const parts = [{"n": "01", "name": "Чек", "s": [0, 1]}, {"n": "02", "name": "Связи", "s": [2, 3]}, {"n": "03", "name": "Соединение", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, violet, gold, red, ink, dim, navy, each, box, txt, badge, appear, track, mark, table}) => {
    const whole=k===6;
    if(k===2) return table([['order_id','day','amount'],[['1068',blue],'8 марта',['4 460',mint]]],[113,120,128],52,56)+
      appear(txt(200,211,'orders · 1 строка',19,blue));
    return badge(200,36,216,'Заказ 1068  ·  4 460 ₽',blue,45)+
      each(['Плед','Наволочка'],(s,i)=>{
        const x=106+i*188, c=whole?red:k===4+i?gold:i?mint:violet;
        return track('M200 60V78Q200 91 '+x+' 91V115',c,.08*i)+
          box(x-86,115,172,97,c,navy,12)+
          txt(x,139,s,18,c)+txt(x,167,k===0?'1 шт.':k===1?'Код '+(i+3):whole?'4 460 ₽':i?'1 120 ₽':'3 340 ₽',24,ink)+
          txt(x,198,k===4+i?'Чек 4 460 ₽':k>=3?'1068 · '+(i+1):'',15,k===4+i?gold:dim)+
          (k>=6?appear(mark(x,236,!whole),.4):'');
      });
  }, [6]);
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
 title: "Сколько раз посчитают одну наволочку",
 hint: "Установите три наволочки и два события. Угадайте, какой итог изменится, если разделить наволочки на три позиции.",
 controls: [
  ["qty","Наволочек в заказе 1068",1,1,4,1,"шт."],
  ["separate","Записать каждую отдельной позицией",false],
  ["events","Событий заказа",2,1,3,1],
  ["metric","Что суммирует запрос","items",[["items","Стоимость позиций"],["bill","Сумма чека"],["first","Сначала по заказу"]]]
 ],
 render(v,u) {
  const entries=[["Плед",1,3340]];
  for (let i=0;i<(v.separate?v.qty:1);i++) entries.push(["Наволочка",v.separate?1:v.qty,1120]);
  const price=entries.reduce((n,[,q,p])=>n+q*p,0);
  const rows=entries.flatMap(([name,q,p],i)=>Array.from({length:v.events},(_,j)=>[i+1,name+" × "+q,j+1,v.metric==="bill"?price:q*p]));
  const grouped=v.metric==="first", total=grouped?price:rows.reduce((s,r)=>s+r[3],0);
  const extra=total-price;
  const marked=rows.map((r,i)=>v.metric==="bill"?i>0:r[2]>1);
  const visible=grouped?u.flow([["Позиции",entries.length+" → 1","teal"],["История",v.events+" → 1","blue"],["Заказ 1068",u.num(price)+" ₽","teal"]]):
   u.table(["№","Товар","Событие","Вклад, ₽"],rows.map(r=>[r[0],r[1],r[2],u.num(r[3])]),rows.flatMap((r,i)=>marked[i]?[i]:[]));
  return {
   result:"В расчёте "+u.num(total)+" ₽. Лишних "+u.num(extra)+" ₽",
   why:grouped?"После отдельной группировки в каждой таблице осталась одна строка на заказ. Их соединение даёт одну сумму.":(v.metric==="bill"?"Сумма заказа входит в каждую пару позиции и события. Число пар равно "+entries.length+" × "+v.events+".":"Каждая позиция встречается столько раз, сколько событий в журнале. Множитель равен "+v.events+".")+(extra?" Выделены повторные вклады.":" Повторных вкладов нет."),
   tone:extra?"bad":"ok",
   view:u.stats([["Чек, ₽",u.num(price)],["Штук",1+v.qty],["Строк результата",grouped?1:rows.length]])+visible
  };
 },
 tests:[[{},"В расчёте 8920"],[{qty:3},"13400"],[{qty:3,metric:"bill"},"26800"],[{qty:3,separate:true,metric:"bill"},"53600"],[{metric:"first",events:3},"В расчёте 4460"],[{events:1},"Лишних 0"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "В orders заказ 1068 на 4 460 ₽ записан один раз. В нём плед за 3 340 ₽ и наволочка за 1 120 ₽. Когда в выгрузке появится вторая строка с суммой 4 460 ₽?", "opts": [["При сложении цен двух товаров в заказе"], ["При соединении заказа с позициями", 1], ["При расчёте стоимости пледа"]], "why": "У второй позиции тот же номер заказа. Запись в orders одна, стоимость пледа равна 3 340 ₽."},
    q2: {"sec": "method", "q": "В заказе две наволочки с одним артикулом, но разными ценами. Номера позиций начинаются с единицы в каждом заказе. Какой ключ однозначно найдёт позицию во всей выгрузке?", "opts": [["Номер заказа и номер позиции", 1], ["Номер заказа и артикул"], ["Артикул товара и номер позиции"]], "why": "Обе наволочки имеют один код и входят в один заказ. Различаются номера позиций."},
    q3: {"sec": "code", "q": "В receipt строки с id 1017, 1068, 1068 и 1082. Что в результате запроса будет равно трём?", "opts": [["Значение COUNT(*)"], ["Число столбцов"], ["Число разных id", 1]], "why": "В выгрузке четыре строки, а в результате запроса два столбца. Уникальных номеров три.", "code": "SELECT COUNT(*), COUNT(DISTINCT id) FROM receipt", "lang": "sql"},
    q4: {"sec": "method", "q": "Два разных заказа стоят по 900 ₽. Сколько даст SUM(DISTINCT amount) по этим заказам?", "opts": [["1 800 ₽"], ["900 ₽", 1], ["0 ₽"]], "why": "Оба числа совпадают, поэтому остаётся одно значение 900. Для полной суммы нужно учитывать каждую покупку."},
    q5: {"sec": "method", "q": "Заказ есть в orders, а в таблице позиций items для него нет строк. Какое соединение по номеру заказа сохранит его в результате?", "opts": [["items LEFT JOIN orders"], ["orders INNER JOIN items"], ["orders LEFT JOIN items", 1]], "why": "LEFT JOIN сохраняет все строки таблицы слева. Если слева заказы, для такого заказа получим пустые поля позиции. Если слева позиции, создавать строку будет не из чего."}
  };
  window.PAGE = {
    id:"de-3-1", short:"DE-03", title:"Что означает одна строка", where:"модуль «Дата инженерия», тема 03 «Как устроена база магазина», страница 3.1",
    aiData:"Возьмём три заказа от 8 марта из учебного магазина. Заказ 1017 на 2 860 ₽ содержит настольную лампу, 1082 на 2 040 ₽ — вазу. В заказе 1068 плед за 3 340 ₽ и наволочка за 1 120 ₽. Все товары купили по одной штуке. В задаче нет доставки, общей скидки или доплаты.",
    scene: {parts, mount, info:"Строки чека",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В заказе 1068 два товара — плед и наволочка. Чтобы собрать посылку, кладовщику нужен перечень товаров. Покупателю для оплаты достаточно одной суммы. Что получится, если рядом с каждым товаром указать стоимость всего заказа, а потом сложить числа в этом столбце?"},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "WITH contents AS (\n    SELECT order_id, COUNT(*) AS positions, SUM(qty*price) AS goods\n    FROM lines\n    GROUP BY order_id\n)\nSELECT o.id, o.amount, c.positions, c.goods\nFROM orders AS o\nLEFT JOIN contents AS c ON c.order_id=o.id\nWHERE o.day='2026-03-08'\nORDER BY o.id"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nCREATE TABLE orders(id INTEGER PRIMARY KEY, day TEXT, amount INTEGER);\nCREATE TABLE lines(order_id INTEGER, line_no INTEGER, product_id INTEGER,\n                   qty INTEGER, price INTEGER, PRIMARY KEY(order_id,line_no));\nINSERT INTO orders VALUES\n (1017,'2026-03-08',2860),(1068,'2026-03-08',4460),(1082,'2026-03-08',2040);\nINSERT INTO lines VALUES\n (1017,1,25,1,2860), (1068,1,3,1,3340), (1068,2,4,1,1120), (1082,1,31,1,2040);\nCREATE VIEW receipt AS\n SELECT o.id, l.line_no, l.product_id, o.amount, l.qty*l.price AS subtotal\n FROM orders AS o JOIN lines AS l ON o.id=l.order_id\n WHERE o.day='2026-03-08';\n\"\"\")\n\nfor row in db.execute(\"SELECT * FROM receipt ORDER BY id,line_no\"):\n    print(*row)\nbefore = db.execute(\"SELECT COUNT(*), SUM(amount) FROM orders WHERE day='2026-03-08'\").fetchone()\nafter = db.execute(\"\"\"\n    SELECT COUNT(*), COUNT(DISTINCT id), SUM(amount), SUM(subtotal)\n    FROM receipt\n\"\"\").fetchone()\nprint(\"До соединения:\", *before)\nprint(\"После соединения:\", *after)\nassert before == (3, 9360) and after == (4, 3, 13820, 9360)\nassert not db.execute(\"\"\"\n    SELECT id FROM receipt GROUP BY id HAVING SUM(subtotal) <> MAX(amount)\n\"\"\").fetchall()", "out": "1017 1 25 2860 2860\n1068 1 3 4460 3340\n1068 2 4 4460 1120\n1082 1 31 2040 2040\nДо соединения: 3 9360\nПосле соединения: 4 3 13820 9360"}}, glossary:{"word1": {"t": "Уровень детализации", "en": "Grain", "d": "Что именно описывает одна строка набора данных."}, "word2": {"t": "Ключ", "en": "Candidate key", "d": "Минимальный набор полей, однозначно определяющий строку по правилам задачи."}, "word3": {"t": "Кратность связи", "en": "Cardinality", "d": "Сколько записей могут соответствовать одной записи с другой стороны связи."}, "word4": {"t": "Соединение", "en": "Join", "d": "Операция, которая сопоставляет строки двух наборов по заданному правилу."}, "word5": {"t": "Проекция", "en": "Projection", "d": "Выбор столбцов и выражений для результата запроса."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-3-1-receipt-lines.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Что означает одна строка». Задание — В копии примера добавьте к заказу 1068 ещё одну позицию с товаром 4 за 900 ₽, количество 1. Исправьте сумму заказа. До запуска запишите ожидаемые четыре числа после соединения и замените эталонные значения в проверке. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как записать вторую наволочку». Сравни условия «Цена в позиции» и «Количество из заказа». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Что означает одна строка» есть раздел «Когда сумма позиций не совпадёт с чеком». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
