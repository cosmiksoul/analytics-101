(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Первая оплата", "У заказа 1017 меняется значение. Условие вызова функции выполнено.", "Сайт, 1017", "created → paid", "Вызов функции", "1 переход"], ["История записана", "В журнал поступают обе версии. После подтверждения их можно прочитать вместе с карточкой.", "Заказ 1017", "Вставить переход", "created → paid", "1 запись"], ["Сайт повторяет запрос", "Новое значение совпадает с прежним. Повторной оплаты в журнале нет.", "Сайт, 1017", "paid → paid", "Функция пропущена", "1 запись"], ["Сотрудник меняет заказ", "Поддержка пишет напрямую в таблицу. То же правило срабатывает для второго заказа.", "Поддержка, 1082", "created → paid", "Вызов функции", "2 записи"], ["Новый статус", "В приложении появилось новое действие. В журнале список допустимых значений остался прежним.", "Поддержка, 1017", "paid → returned", "Проверка CHECK", "Отказ"], ["Откат изменения", "Запись в журнал не прошла. Заказ 1017 сохраняет последнее подтверждённое состояние.", "Ошибка журнала", "Откат обновления", "1017 всё ещё paid", "2 записи"], ["Массовая отмена", "Одна команда нашла два оплаченных заказа. Условие срабатывает на обеих строках.", "1017 и 1082", "paid → cancelled", "2 вызова функции", "+2 записи"], ["Сверка по номерам", "У каждого заказа есть оплата и отмена. Неудавшийся возврат не попал в историю.", "2 заказа", "2 + 2 перехода", "4 строки журнала", "0 возвратов"]];
  const experiment = ["Какой путь записи сохранит обе оплаты", "Сравните первые успешные оплаты сайта и поддержки. Повтор и возврат пока отложим. У сотрудника есть прямой доступ к обновлению заказа.", ["Где журнал", "Сайт", "Поддержка"], [["Только на сайте", [["Карточка", "paid", "paid"], ["История", "1", "0"]], "Одна запись", "Второй клиент меняет только карточку. История оплаты 1082 отсутствует."], ["Оба приложения", [["Карточка", "paid", "paid"], ["История", "1", "1"]], "Две записи", "Обе программы выполняют запись в журнал. При добавлении третьего клиента это правило придётся проверить снова."], ["Только триггер", [["Карточка", "paid", "paid"], ["История", "1", "1"], ["Вызовы функции", "1", "1"]], "Два вызова", "Прямое обновление тоже вызывает функцию. В каждой транзакции есть запись истории."], ["Сайт и триггер", [["Карточка", "paid", "paid"], ["История", "2", "1"]], "Три записи", "Сайт сохранил прежнюю команду добавления истории. Без защиты от повтора оплата 1017 записана дважды."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "3.5";
  const parts = [{"n": "01", "name": "Два приложения", "s": [0, 1]}, {"n": "02", "name": "Журнал", "s": [2, 3]}, {"n": "03", "name": "Ошибка", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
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
 title:"Сколько записей останется после одной команды",
 hint:"Задайте четыре изменения и один неподдерживаемый возврат. Какой путь записи позволит сотруднику сохранить статус без следа?",
 controls:[
  ["n","Строк в команде",6,2,10,1],
  ["different","Строк с новым значением, не больше размера группы",4,1,10,1],
  ["writer","Кто меняет заказы","desk",[["site","Сайт"],["desk","Поддержка"]]],
  ["place","Где пишется история","db",[["site","Только сайт"],["db","Триггер"],["both","Сайт и триггер"]]],
  ["fail","Один переход в returned",true]
 ],
 render(v,u){
  const n=Math.min(v.n,v.different), writers=Number(v.place!=="site")+Number(v.writer==="site"&&v.place!=="db");
  const rejected=writers>0&&v.fail, committed=rejected?0:n, events=committed*writers;
  const cells=Array.from({length:v.n},(_,i)=>[String(i+1),i>=n?"muted":i===0&&v.fail?"red":"teal",i>=n?"Статус прежний":i===0&&v.fail?"Возврат":"Отмена"]);
  return {
   result:"Изменений сохранено "+committed+", новых строк истории "+events,
   why:(v.different>v.n?"Число изменений ограничено размером группы. ":"")+(rejected?"Проверка истории запретила возврат. Вся команда откатилась, прежние статусы на месте.":writers===0?"Прямое обновление прошло мимо журнала. Смен статуса без истории "+n+".":writers===2?"Каждый переход записан двумя способами. Лишних строк "+n+".":"Каждая смена статуса записана один раз.")+" Серые ячейки показывают прежнее значение, зелёные — попытку отмены, красная — попытку возврата.",
   tone:rejected?"warn":events!==committed?"bad":"ok",
   view:u.strip(cells)+u.flow([["Строк в команде",String(v.n),"blue"],["Меняют статус",n+" из "+v.n,"gold"],["Точек записи",String(writers),writers===1?"teal":"red"],["Исход",rejected?"Откат":"Подтверждение",rejected?"red":"teal"]])
  };
 },
 tests:[[{},"сохранено 0"],[{fail:false},"сохранено 4, новых строк истории 4"],[{place:"site"},"сохранено 4, новых строк истории 0"],[{fail:false,place:"both",writer:"site"},"истории 8"],[{n:2,fail:false},"сохранено 2"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему попытка поставить returned в сцене не изменила карточку?", "opts": [["Журнал отклонил запись в той же транзакции", 1], ["Пользователь не нажал кнопку"], ["Фоновый процесс вернул оплату"]], "why": "Команда дошла до триггера, а проверка статуса в журнале прервала её. Отдельной задачи не было."},
    q2: {"sec": "code", "q": "Что происходит при повторном присвоении paid?", "opts": [["Создаются два перехода"], ["Условие ложно, функция не вызывается", 1], ["Строка заказа удаляется"]], "why": "Значения совпадают. Условие управляет только вызовом функции и не удаляет заказ.", "code": "WHEN (OLD.status IS DISTINCT FROM NEW.status)", "lang": "sql"},
    q3: {"sec": "method", "q": "Что означает FOR EACH ROW при изменении двух статусов?", "opts": [["Один вызов на таблицу"], ["Один вызов на всё обновление"], ["До двух вызовов при проверке условия", 1]], "why": "Каждая затронутая строка проверяется отдельно. Обе изменились, поэтому в опыте вызовов два."},
    q4: {"sec": "method", "q": "Где найти прежний статус в PostgreSQL?", "opts": [["OLD.status", 1], ["NEW.status"], ["event_id"]], "why": "NEW содержит результат изменения. Идентификатор события не хранит прежнее значение."},
    q5: {"sec": "method", "q": "Зачем в T-SQL после отката стоит THROW?", "opts": [["Для повторного списания"], ["Чтобы сообщить вызывающему коду об ошибке", 1], ["Для создания триггера"]], "why": "Откат вернул состояние, а клиенту ещё нужен сигнал об отказе. THROW не повторяет команду."},
    q6: {"sec": "method", "q": "Какую операцию этот триггер пропустит?", "opts": [["Оплату через сайт"], ["Отмену сразу двух оплаченных заказов"], ["Создание нового заказа через INSERT", 1]], "why": "Событие ограничено обновлением статуса. Источник команды и число изменённых строк этому не мешают."}
  };
  window.PAGE = {
    id:"de-3-5", short:"DE-03", title:"Функции, триггеры и обработка ошибок", where:"модуль «Дата инженерия», тема 03 «Как устроена база магазина», страница 3.5",
    aiData:"Возьмём два номера из учебного магазина и начнём с момента создания заказов 1017 и 1082. Дальше специально изменим ход событий. Все последующие команды относятся только к копии. В исходном магазине у 1082 не было отмены.",
    scene: {parts, mount, info:"Журнал статусов", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Сайт после успешной оплаты выполняет две команды. Первая меняет статус в карточке, вторая добавляет строку истории. Программа сотрудника выполняет только первую. Пока аналитик смотрит на карточку, разницы не видно."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "CREATE TRIGGER log_status AFTER UPDATE OF status ON orders\nFOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)\nEXECUTE FUNCTION pg_temp.log_status()"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "UPDATE orders\nSET status = CASE WHEN id=1017 THEN 'returned'\n                  ELSE 'cancelled' END\nWHERE id IN (1017,1082,9001,9002,9003,9004)"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nCREATE TABLE orders(id INTEGER PRIMARY KEY, status TEXT NOT NULL);\nINSERT INTO orders VALUES (1017,'created'),(1082,'created');\nCREATE TABLE history (\n    id INTEGER, was TEXT,\n    now TEXT CHECK(now IN ('paid','cancelled'))\n);\nCREATE TRIGGER log_status AFTER UPDATE OF status ON orders\nFOR EACH ROW WHEN OLD.status <> NEW.status\nBEGIN\n  INSERT INTO history VALUES(NEW.id, OLD.status, NEW.status);\nEND;\n\"\"\")\n\ndef change(key, value):\n    try:\n        with db:\n            db.execute(\"UPDATE orders SET status=? WHERE id=?\", (value, key))\n    except sqlite3.IntegrityError:\n        print(\"Отказ журнала:\", key, value)\n\nchange(1017, \"paid\")\nchange(1017, \"paid\")\nchange(1082, \"paid\")\nchange(1017, \"returned\")\nbefore = db.execute(\"SELECT * FROM orders ORDER BY id\").fetchall()\nprint(\"После ошибки:\", before)\nassert before == [(1017, \"paid\"), (1082, \"paid\")]\n\nwith db:\n    db.execute(\"UPDATE orders SET status='cancelled' WHERE status='paid'\")\nevents = db.execute(\"SELECT * FROM history ORDER BY rowid\").fetchall()\nprint(\"Переходы:\", events)\nassert sorted(events) == sorted(\n    (k, a, b) for k in [1017, 1082]\n    for a, b in [(\"created\", \"paid\"), (\"paid\", \"cancelled\")]\n)", "out": "Отказ журнала: 1017 returned\nПосле ошибки: [(1017, 'paid'), (1082, 'paid')]\nПереходы: [(1017, 'created', 'paid'), (1082, 'created', 'paid'), (1017, 'paid', 'cancelled'), (1082, 'paid', 'cancelled')]"}}, glossary:{"word1": {"t": "Триггер", "en": "Trigger", "d": "Правило базы, которое запускает заданное действие при событии в таблице."}, "word2": {"t": "Функция", "en": "Function", "d": "Именованный фрагмент программы, которому база может передать строки операции."}, "word3": {"t": "Обработчик", "en": "Exception handler", "d": "Участок кода, который выполняется при определённой ошибке."}, "word4": {"t": "Массовое обновление", "en": "Bulk update", "d": "Изменение множества строк одной командой."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["log.sql", "Функция, триггер и проверка отказа в PostgreSQL"], ["try-catch.sql", "Пример обработки ошибки для SQL Server на T-SQL"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-3-5-status-trigger.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Функции, триггеры и обработка ошибок». Задание — Замените в Python повторную оплату 1017 на отмену. Оставьте попытку вернуть товар и массовую отмену. Сколько переходов запишется до массовой команды и сколько после неё? Измените первую проверку состояния. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какой путь записи сохранит обе оплаты». Сравни условия «Только на сайте» и «Сайт и триггер». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Функции, триггеры и обработка ошибок» есть раздел «Какая история останется за пределами опыта». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
