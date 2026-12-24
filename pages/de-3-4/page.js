(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Последняя ваза", "На складе одна свободная ваза. Резервов ещё нет, поэтому по двум таблицам получается единица.", "Товар 31", "Сверить склад", "1 + 0", "1 штука"], ["Два чтения", "Оба покупателя прочитали количество до изменения. Право на покупку пока никто не получил.", "A и B", "Прочитать запас", "A видит 1, B видит 1", "0 резервов"], ["Запись A", "Остаток подходит под условие. Внутри A он стал нулевым.", "Заказ 9001", "1 − 1", "Возвращён код 31", "Осталось 0"], ["Резерв A", "Код товара перешёл в запись о резерве. До подтверждения эту запись ещё можно отменить.", "Код 31", "Вставить 9001", "Резерв в A", "Пока без COMMIT"], ["Запись B", "Заказ 9002 просит изменить ту же строку. База ждёт исхода первой транзакции.", "Заказ 9002", "Изменить товар 31", "Строка занята A", "B ждёт"], ["Подтверждение A", "Остаток и резерв подтверждены вместе. Теперь B может продолжить.", "A", "COMMIT", "0 свободно, 1 резерв", "9001 подтверждён"], ["Повтор условия", "В Read Committed база проверяет обновлённый остаток. Код товара для второго резерва не вернётся.", "B видит 0", "Проверить 0 ≥ 1", "Нет совпадения", "0 новых резервов"], ["Сверка", "По заказу 9002 изменений нет. Сумма свободных и зарезервированных ваз вернулась к исходной единице.", "Склад и резервы", "0 + 1", "Только 9001", "1 штука"]];
  const experiment = ["Кто успеет зарезервировать вазу", "Оба сеанса уже прочитали единицу. Выберите порядок и уровень изоляции. В варианте с повтором вернитесь к чтению остатка.", ["Первый шаг", "Ответ второго", "Резерв"], [["A подтверждает", [["A пишет", "B ждёт", "В работе"], ["A фиксирует", "B меняет 0 строк", "9001"]], "Ваза у 9001", "При Read Committed после ожидания B проверяет обновлённый остаток. Свободных ваз нет."], ["A отменяет", [["A пишет", "B ждёт", "В работе"], ["A отменяет", "B меняет 1 строку", "9002"]], "Ваза у 9002", "Откат восстановил единицу. При подтверждении B сохраняется один резерв."], ["B пишет раньше", [["B пишет", "A ждёт", "В работе"], ["B фиксирует", "A меняет 0 строк", "9002"]], "Ваза у 9002", "В Read Committed первой изменила строку B. Время предварительного чтения не дало A преимущества."], ["Repeatable Read", [["A пишет", "B ждёт", "В работе"], ["A фиксирует", "Ошибка 40001", "9001"], ["Повтор B", "Остаток 0", "9001"]], "B начинает заново", "Прежнее чтение B устарело. Повтор всей транзакции уже видит ноль и не создаёт второго резерва."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "3.4";
  const parts = [{"n": "01", "name": "Два клиента", "s": [0, 1]}, {"n": "02", "name": "Резерв", "s": [2, 3]}, {"n": "03", "name": "Ожидание", "s": [4, 5]}, {"n": "04", "name": "Результат", "s": [6, 7]}];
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
 title:"Кому достанутся вазы после ожидания",
 hint:"Дайте B две вазы при запасе три. Сравните расчёт остатка до ожидания и проверку при записи. Найдите лишнюю штуку.",
 controls:[
  ["initial","Свободно в начале",1,1,4,1,"шт."],
  ["need","Сколько просит B",1,1,3,1,"шт."],
  ["a","Сеанс A после резерва одной вазы","commit",[["commit","Подтвердить"],["rollback","Откатить"]]],
  ["mode","Как пишет B","rc",[["rc","Read Committed"],["old","Готовое число"],["rr","Repeatable Read"]]]
 ],
 render(v,u){
  const planned=v.initial-v.need, possible=planned>=0, a=Number(v.a==="commit"), left=v.initial-a;
  const retry=possible&&v.mode==="rr"&&a===1;
  const old=v.mode==="old", b=possible&&(old||left>=v.need)?v.need:0;
  const final=old&&b?planned:left-b, sum=a+b+final, deviation=sum-v.initial;
  const steps=[
   ["Оба читают","В наличии "+v.initial+". Для B требуется "+v.need+".","blue"],
   ["A меняет строку","До подтверждения в A осталось "+(v.initial-1)+".","gold"],
   ["B",possible?"Попытка записи ждёт исхода A.":"Запрошено больше исходного запаса. До записи дело не дойдёт.",possible?"gold":"muted"],
   ["A",a?"Подтверждена одна ваза. Свободно "+left+".":"Отмена возвращает исходный запас "+left+".","teal"]
  ];
  if(retry)steps.push(["B · 40001","Откат и новый запуск. При повторном чтении осталось "+left+".","gold"]);
  steps.push(["Итог B",!b?"Резерв отклонён.":old?"Записано ранее вычисленное число "+planned+".":"В базе выполнено "+left+" − "+b+" = "+final+".",deviation?"red":b?"teal":"muted"]);
  return {
   result:"Резерв A "+a+", резерв B "+b+", остаток "+final+". Лишних "+deviation,
   why:"Склад после операции даёт "+a+" + "+b+" + "+final+" = "+sum+" при исходном запасе "+v.initial+". "+(deviation?"B при записи не учла подтверждённое списание A.":retry?"Повтор всей транзакции позволил проверить актуальное количество.":!b?"На всю заявку B не хватает товара.":"Сумма резервов и остатка совпала с начальным запасом."),
   tone:deviation?"bad":!b?"warn":"ok",
   view:u.line(steps)+u.stack([["У A",a,"teal"],["У B",b,"blue"],["Свободно",final,"gold"]].filter(x=>x[1]>0))
  };
 },
 tests:[[{},"резерв B 0, остаток 0"],[{a:"rollback"},"резерв B 1"],[{mode:"old"},"Лишних 1"],[{initial:3,need:2,mode:"old"},"остаток 1. Лишних 1"],[{initial:3,need:2,mode:"rr"},"резерв B 2, остаток 0"],[{initial:2,need:2},"резерв B 0, остаток 1"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему B ждала на шаге записи в сцене?", "opts": [["В A не закончилась транзакция с изменением той же строки", 1], ["В B был обычный SELECT"], ["Код 31 отсутствовал"]], "why": "Запись A удерживала блокировку. Код был найден, а само чтение не забирает товар."},
    q2: {"sec": "code", "q": "Обновление возвращает qty. Что означает (0,) в Python?", "opts": [["Не найден товар"], ["Команда изменила строку, остаток стал нулевым", 1], ["Список пуст"]], "why": "RETURNING отдаёт новое значение для успешного обновления. При отсутствии строки fetchone вернёт None.", "code": "row = db.execute(sql).fetchone()", "lang": "python"},
    q3: {"sec": "method", "q": "Что отменит ROLLBACK в A до подтверждения?", "opts": [["Только резерв"], ["Изменения обоих сеансов"], ["Списание и резерв в A", 1]], "why": "Оба действия входят в транзакцию A. B управляет своей транзакцией независимо."},
    q4: {"sec": "method", "q": "Что делать при ошибке 40001?", "opts": [["Немедленно подтвердить заказ"], ["Отменить транзакцию и заново выполнить её логику", 1], ["Повторять только INSERT"]], "why": "Решение основано на старом чтении. Вставка без проверки или обещание товара могут нарушить правило."},
    q5: {"sec": "method", "q": "Как обнаружить два резерва при нулевом остатке и одной исходной вазе?", "opts": [["Проверить сумму остатка и резервов", 1], ["Убедиться, что qty не меньше нуля"], ["Посмотреть только номер товара"]], "why": "Получится 0 + 2 вместо 1. Код товара и неотрицательный остаток сами по себе ошибку не выявят."}
  };
  window.PAGE = {
    id:"de-3-4", short:"DE-03", title:"Транзакции и конкурирующие записи", where:"модуль «Дата инженерия», тема 03 «Как устроена база магазина», страница 3.4",
    aiData:"После пополнения на складе снова есть одна ваза с кодом 31. Создадим для опыта два новых заказа, 9001 и 9002. Каждый запрашивает по одной штуке. В таблице `stock` одна строка на товар, в `reservations` одна строка на заказ. В конце опыта сверим количество и номер покупателя, которому досталась ваза.",
    scene: {parts, mount, info:"Последняя ваза", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Пусть сайт вычитает единицу из прочитанного числа и записывает результат. Оба клиента прочитали единицу. Оба записали ноль. Если каждый ещё и подтвердил свой заказ, у магазина две обещанные вазы при одном товаре на складе."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "UPDATE de34.stock SET qty=qty-1\nWHERE sku=31 AND qty>=1\nRETURNING sku"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\", isolation_level=None)\ndb.executescript(\"\"\"\nCREATE TABLE stock(sku INTEGER PRIMARY KEY, qty INTEGER NOT NULL CHECK(qty>=0));\nINSERT INTO stock VALUES (31,1);\nCREATE TABLE reservations(order_id INTEGER PRIMARY KEY, sku INTEGER);\n\"\"\")\n\ndef reserve(order_id, cancel=False):\n    db.execute(\"BEGIN\")\n    row = db.execute(\"\"\"\n        UPDATE stock SET qty=qty-1\n        WHERE sku=31 AND qty>=1\n        RETURNING qty\n    \"\"\").fetchone()\n    if row is None:\n        db.execute(\"ROLLBACK\")\n        return \"нет товара\"\n    db.execute(\"INSERT INTO reservations VALUES (?,31)\", (order_id,))\n    db.execute(\"ROLLBACK\" if cancel else \"COMMIT\")\n    return \"отмена\" if cancel else \"резерв\"\n\nprint(9000, reserve(9000, cancel=True))\nassert db.execute(\"SELECT qty FROM stock\").fetchone() == (1,)\nprint(9001, reserve(9001))\nprint(9002, reserve(9002))\nleft = db.execute(\"SELECT qty FROM stock\").fetchone()[0]\nheld = db.execute(\"SELECT order_id FROM reservations\").fetchall()\nprint(\"Остаток:\", left, \"Заказы:\", held)\nassert (left, held) == (0, [(9001,)])\nassert left + len(held) == 1", "out": "9000 отмена\n9001 резерв\n9002 нет товара\nОстаток: 0 Заказы: [(9001,)]"}}, glossary:{"word1": {"t": "Инвариант", "en": "Invariant", "d": "Условие, которое должно сохраняться после каждой завершённой операции."}, "word2": {"t": "Транзакция", "en": "Transaction", "d": "Набор действий, изменения которого база подтверждает или отменяет вместе."}, "word3": {"t": "Сеанс", "en": "Session", "d": "Работа клиента в одном подключении к базе."}, "word4": {"t": "Уровень изоляции", "en": "Isolation level", "d": "Правила видимости и взаимодействия параллельных транзакций."}, "word5": {"t": "Блокировка строки", "en": "Row lock", "d": "Механизм, который заставляет конфликтующие операции с записью дождаться исхода транзакции."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["sessions.sql", "Восемь шагов для двух подключений к отдельной учебной базе PostgreSQL"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-3-4-last-vase.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Транзакции и конкурирующие записи». Задание — Измените начальный остаток на две вазы и оставьте заявки по одной штуке. Пройдите сценарий с двумя подтверждениями в Read Committed. Что изменится в ожидании B и в итоговой сверке? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кто успеет зарезервировать вазу». Сравни условия «A подтверждает» и «Repeatable Read». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Транзакции и конкурирующие записи» есть раздел «Что делать, если подтверждение потерялось». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
