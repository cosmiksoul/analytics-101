(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Исходная точка", "Снимок отражает два заказа на одной границе журнала. В файле они получили разные позиции доставки.", "LSN 300", "Чтение снимка", "1017 и 1068", "2 строки"], ["Продолжение", "Обе строки уже приняты. Если начать с позиции 3, в копию не попадёт новый заказ.", "Смещения 0 и 1", "Сохранить позицию", "Следующее 2", "Нет разрыва"], ["Вставка", "В журнале появилась новая покупка. Из after сохраняем всю учебную строку.", "Позиция 2", "op=c", "1082 · paid", "3 заказа"], ["Исправление", "Заказ 1068 оплатили. В копии у него меняется только статус.", "Позиция 3", "op=u", "1068 · paid", "3 оплаченных"], ["Удаление", "У 1017 новой версии нет. Удаляем ключ и подтверждаем изменение вместе с позицией.", "Позиция 4", "op=d", "Убрать 1017", "Дальше 5"], ["Сбой подтверждения", "Система доставки снова присылает удаление. Местная позиция уже продвинулась дальше.", "Повтор позиции 4", "4 меньше 5", "Пропускаем", "2 заказа"], ["Старый снимок", "Из первой строки можно было бы снова создать 1017. Прежнее смещение помогает распознать повтор.", "Повтор позиции 0", "0 меньше 5", "1017 не вернулся", "2 заказа"], ["Маркер удаления", "Сообщение с пустым значением не создаёт новую покупку. Сверяем оставшиеся статусы с источником.", "Позиция 5", "value равно null", "1068 и 1082", "Дальше 6"]];
  const experiment = ["Где начать после снимка", "Предскажите состав копии при разных способах чтения. В варианте с разрывом намеренно выключена проверка порядка.", ["Этап", "Ключи в копии", "Проблема"], [["С позиции 2", [["После снимка", "1017 и 1068", "Нет"], ["После журнала", "1068 и 1082", "Нет"]], "Копия совпала", "Вставка 1082 прочитана, статус 1068 обновлён, 1017 удалён."], ["С позиции 3", [["После снимка", "1017 и 1068", "Пропущена 2"], ["После журнала", "Только 1068", "Нет 1082"]], "Пропущен заказ", "Начав слишком поздно, потеряли вставку. Обычный код остановился бы на разрыве."], ["Повтор удаления", [["После позиции 4", "1068 и 1082", "Нет"], ["Снова 4", "1068 и 1082", "Повтор пропущен"]], "Два заказа", "Сохранённое следующее смещение 5 уже подтверждает применение сообщения 4."], ["Принять старое без проверки", [["После удаления", "1068 и 1082", "Нет"], ["Повтор снимка", "Все три", "Лишний 1017"]], "Заказ вернулся", "Без проверки позиции запись r из начала файла восстановила уже удалённый заказ."], ["Проверять повторы", [["После удаления", "1068 и 1082", "Нет"], ["Повтор снимка", "1068 и 1082", "Повтор пропущен"]], "Копия совпала", "Смещение 0 уже пройдено. Версия из снимка не заменяет новое состояние."]]];
  const parts = [{"n": "01", "name": "Снимок", "s": [0, 1]}, {"n": "02", "name": "Изменения", "s": [2, 3]}, {"n": "03", "name": "Удаление", "s": [4, 5]}, {"n": "04", "name": "Повтор", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, gold, red, dim, rail, each, repeat, path, txt, badge, appear, track}) => {
    const ptr=[2,2,3,4,5,5,5,6][k], removed=ptr>4;
    return txt(17,24,k?'Позиция в журнале':'Снимок · LSN 300',17,dim,260,'start')+
      repeat(6,i=>{
        const x=42+i*63, c=k===5&&i===4||k===6&&i===0?gold:i<ptr?i===4?red:mint:dim;
        return txt(x,59,i,16,c)+badge(x,99,56,['r','r','c','u','d','null'][i],c,42);
      })+track('M12 136H'+(11+63*ptr),gold)+
      txt(15,171,'В таблице',17,dim,160,'start')+
      each([1017,1068,1082],(id,i)=>{
        const x=72+i*128;
        return badge(x,219,107,id,!i&&removed?red:i===2&&ptr<3?rail:mint)+
          (!i&&removed?appear(path('M24 235L120 203',red,3)):'');
      });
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
 title:"Вернётся ли удалённая покупка",
 hint:"Начните с позиции 3 без контроля и повторите старую версию. Получите верное число оплат при неверном составе заказов.",
 controls:[
  ["begin","Начать после снимка с позиции",2,2,5,1],
  ["check","Проверять очередность и отбрасывать повторы",true],
  ["again","Дополнительных доставок удаления",1,0,3,1],
  ["old","Получить старую запись 1017 после удаления",true]
 ],
 render(v,u){
  const copy=new Map([[1017,"paid"],[1068,"created"]]), target=new Map([[1068,"paid"],[1082,"paid"]]);
  const records=[[0,"r",1017],[1,"r",1068],[2,"c",1082],[3,"u",1068],[4,"d",1017],[5,"null",1017]];
  const stream=records.slice(v.begin,5);
  if(v.begin<=4)stream.push(...Array(v.again).fill(records[4]));
  if(v.old)stream.push(records[0]);
  stream.push(records[5]);
  let next=2, repeats=0, stopped=false;
  const line=[];
  for(const [offset,op,id] of stream){
   if(v.check&&offset>next){line.push([String(offset),"Пропуск, ждали "+next,"red"]);stopped=true;break;}
   if(v.check&&offset<next){line.push([String(offset),"Повтор пропущен","muted"]);repeats++;continue;}
   if(op==="d")copy.delete(id);
   else if(op!=="null")copy.set(id,"paid");
   next=Math.max(next,offset+1);
   line.push([String(offset),op==="null"?"Маркер без значения":op+" · "+id,op==="d"?"gold":"teal"]);
  }
  const keys=[1017,1068,1082], bad=keys.flatMap((k,i)=>copy.get(k)!==target.get(k)?[i]:[]);
  return {
   result:"В копии "+copy.size+", расхождений "+bad.length+", повторов пропущено "+repeats,
   why:stopped?"Не получена позиция 2. Приём остановлен до применения первой записи. Сравнение с конечной выгрузкой показывает, что ещё предстоит изменить.":bad.length?"Подсвечены номера с лишней, отсутствующей или устаревшей строкой. Оплаченных заказов в копии "+[...copy.values()].filter(x=>x==="paid").length+", ожидается 2.":"У обеих сторон два одинаковых ключа и два подтверждённых статуса. Следующее смещение "+next+".",
   view:u.line(line)+u.table(["Номер","После журнала","Источник"],keys.map(k=>[k,copy.get(k)||"—",target.get(k)||"—"]),bad),
   tone:bad.length?"bad":"ok"
  };
 },
 tests:[[{},"В копии 2, расхождений 0, повторов пропущено 2"],[{begin:3},"расхождений 3"],[{begin:3,check:false},"В копии 2, расхождений 2"],[{begin:3,check:false,old:false},"В копии 1, расхождений 1"],[{check:false},"В копии 3, расхождений 1"],[{again:3},"повторов пропущено 4"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Удаление заказа 1017 и следующую позицию 5 записали одной транзакцией. Сразу после этого загрузчик упал. Почему он может продолжить с 5?", "opts": [["Удаление в позиции 4 уже сохранено", 1], ["Заказа 1017 не было в исходной копии"], ["Удаление относится к следующей позиции"]], "why": "В первом снимке 1017 был. Удаление уже записано, а вместе с ним зафиксирована позиция следующего чтения."},
    q2: {"sec": "method", "q": "В сообщении об удалении d поле after пустое. Где найти номер удалённого заказа?", "opts": [["В поле offset"], ["В поле key.id", 1], ["В номере раздела"]], "why": "Ключ определяет заказ. У удалённой строки нет нового состояния, раздел общий для всех сообщений."},
    q3: {"sec": "code", "q": "Получено старое сообщение со смещением 0. Сохранена позиция 5. Как сработает проверка?", "opts": [["Заказ снова попадёт в таблицу"], ["Позиция вернётся к нулю"], ["Функция выйдет до записи", 1]], "why": "Старая позиция меньше сохранённой. Обе таблицы остаются без изменений.", "code": "if offset < position(): return", "lang": "python"},
    q4: {"sec": "method", "q": "В начале в копии были 1017 и 1068. Затем заказ 1017 удалили, а 1082 добавили. Почему сверка по числу строк не покажет разницы?", "opts": [["Один заказ заменил другой", 1], ["Удаление убрало сразу два заказа"], ["Добавление изменило только статус"]], "why": "В обоих случаях строк две. Для проверки состава нужно сравнить сами номера, а для проверки статусов — значения по этим номерам."},
    q5: {"sec": "method", "q": "Что может случиться с местом на диске при длительной остановке чтения слота PostgreSQL?", "opts": [["Место сразу освободится после остановки чтения"], ["Объём WAL вырастет, место может закончиться", 1], ["Размер WAL останется равным размеру слота"]], "why": "Пока настройки позволяют, сервер удерживает журнал изменений для отстающего получателя. При долгой паузе объём журнала растёт."},
    q6: {"sec": "method", "q": "Как различать позиции двух разделов Kafka?", "opts": [["Сравнить смещения как единое время"], ["Хранить одну максимальную позицию для всех"], ["Вести позицию отдельно по разделам", 1]], "why": "Смещения упорядочены внутри раздела. Один максимум может скрыть отставание другого раздела."}
  };
  window.PAGE = {
    id:"de-5-4", short:"DE-05", title:"Как получить удаление из журнала изменений", where:"модуль «Дата инженерия», тема 05 «Как получать изменения из источников», страница 5.4",
    aiData:"В файле `events.jsonl` шесть строк. Каждая строка — отдельное сообщение в формате JSON. Первые две описывают состояние таблицы на старте. Заказ 1017 уже оплачен, а 1068 пока только создан. Числа и последовательность изменений подобраны для опыта с удалением, они не восстанавливают фактическую историю магазина.",
    scene: {parts, mount, info:"Удаление из журнала",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В уроке 1.1 после отмены заказа в журнале появлялась новая запись. Здесь произошло другое. Из таблицы удалили саму строку заказа. Теперь запрос к этой таблице не вернёт ни статус заказа, ни время последнего изменения. Восстановим таблицу по снимку и журналу изменений, а затем проверим, что будет при повторной доставке старых сообщений."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import json\nfrom pathlib import Path\nimport sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nCREATE TABLE orders(id INTEGER PRIMARY KEY, status TEXT NOT NULL);\nCREATE TABLE checkpoint(next_offset INTEGER NOT NULL);\nINSERT INTO checkpoint VALUES (0);\n\"\"\")\nlog = [json.loads(line) for line in Path(\"events.jsonl\").read_text().splitlines()]\n\ndef position():\n    return db.execute(\"SELECT next_offset FROM checkpoint\").fetchone()[0]\n\ndef apply(record):\n    offset = record[\"offset\"]\n    if record[\"partition\"] != 0 or offset > position():\n        raise ValueError(\"Нарушен порядок учебного журнала\")\n    if offset < position():\n        print(\"Повтор позиции\", offset)\n        return\n    key = record[\"key\"][\"id\"]\n    value = record[\"value\"]\n    with db:\n        if value is not None:\n            event = value[\"payload\"]\n            if event[\"op\"] == \"d\":\n                db.execute(\"DELETE FROM orders WHERE id=?\", (key,))\n            elif event[\"op\"] in (\"r\", \"c\", \"u\"):\n                row = event[\"after\"]\n                if row[\"id\"] != key:\n                    raise ValueError(\"Ключ сообщения расходится со строкой\")\n                db.execute(\"\"\"\n                    INSERT INTO orders VALUES (?,?)\n                    ON CONFLICT(id) DO UPDATE SET status=excluded.status\n                \"\"\", (key, row[\"status\"]))\n            else:\n                raise ValueError(\"Неизвестная операция\")\n        db.execute(\"UPDATE checkpoint SET next_offset=?\", (offset+1,))\n\ndef state():\n    return dict(db.execute(\"SELECT id,status FROM orders ORDER BY id\"))\n\nfor record in log[:2]:\n    apply(record)\nprint(\"Снимок:\", state(), \"дальше\", position())\ntry:\n    apply(log[3])  # Пробуем пропустить вставку 1082.\nexcept ValueError:\n    assert position() == 2\nelse:\n    raise AssertionError(\"Пропуск не замечен\")\nfor record in log[2:5]:\n    apply(record)\nprint(\"После удаления:\", state(), \"дальше\", position())\napply(log[4])  # Подтверждение потерялось, сообщение выдано снова.\napply(log[0])  # Старое состояние того же заказа из снимка.\napply(log[5])\nprint(\"Сверка:\", state(), \"дальше\", position())\nsource = json.loads(Path(\"current.json\").read_text())\nassert state() == {row[\"id\"]: row[\"status\"] for row in source}\nassert position() == 6", "out": "Снимок: {1017: 'paid', 1068: 'created'} дальше 2\nПосле удаления: {1068: 'paid', 1082: 'paid'} дальше 5\nПовтор позиции 4\nПовтор позиции 0\nСверка: {1068: 'paid', 1082: 'paid'} дальше 6"}}, glossary:{"word1": {"t": "Захват изменений", "en": "Change data capture", "d": "Получение изменений данных, включая сведения об удалениях."}, "word2": {"t": "Журнал предзаписи", "en": "Write-ahead log", "d": "Журнал PostgreSQL с записями об изменениях, необходимыми для восстановления."}, "word3": {"t": "Логическое декодирование", "en": "Logical decoding", "d": "Извлечение логических изменений из журнала PostgreSQL."}, "word4": {"t": "Слот репликации", "en": "Replication slot", "d": "Состояние на стороне PostgreSQL, которое помогает сохранять нужную получателю часть журнала."}, "word5": {"t": "Смещение", "en": "Offset", "d": "Позиция сообщения внутри раздела журнала доставки."}, "word6": {"t": "Маркер удаления", "en": "Tombstone", "d": "Сообщение с ключом и пустым значением для уплотняемого журнала."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["events.jsonl", "Сокращённые события Debezium и метаданные учебной доставки"], ["current.json", "Состояние источника для итоговой сверки"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-5-4-change-log-delete.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как получить удаление из журнала изменений». Задание — В копии программы передайте в основной цикл только записи 2 и 3. Затем сразу подайте маркер на позиции 5. Предскажите значение контрольной точки и список заказов в момент отказа. Восстановите порядок, чтобы пройти окончательную сверку. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Где начать после снимка». Сравни условия «С позиции 2» и «Проверять повторы». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как получить удаление из журнала изменений» есть раздел «Чем опасна долгая остановка чтения». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
