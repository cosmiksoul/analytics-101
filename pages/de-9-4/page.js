(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Сверка остановила выпуск", "Контроль отличился от утреннего расчёта на стоимость одного заказа. Причина пока не подтверждена.", "07:18 · 2 040 ₽", "Контроль 6 500 ₽", "Разница 4 460 ₽", "42 минуты"], ["Сохраняем прежний срез", "Читатели видят проверенную дату. Бонусы приостановлены, назначено следующее сообщение.", "07:22", "Срез до 11 марта", "9 360 ₽", "Выдача закрыта"], ["Сравниваем времена", "Список файлов получен до появления сайта. Одного чтения каталога оказалось недостаточно.", "07:12 · 2 файла", "07:14 · пришёл web", "В журнале нет 1068", "Найден пропуск"], ["Подтверждаем вход", "Проверили версию и дату файла сайта. К 07:36 снова доступны все три части.", "2 отделения", "Добавить сайт", "3 именных файла", "24 минуты"], ["Собираем отдельно", "Расчёт одной даты завершается в 07:42. Пользователи всё ещё читают прежний срез.", "07:36", "6 минут расчёта", "Кандидат 6 500 ₽", "Без выдачи"], ["Проверяем строки", "У отменённого 1017 сохранился нулевой вклад. Два остальных заказа дают контрольную сумму.", "3 ключа", "2 040 + 0 + 4 460", "Сверка в 07:47", "Совпало"], ["Переключаем", "Обновляем указатель и открываем привычное представление от лица читателя.", "07:47", "Версия 1 → 2", "07:49 · 6 500 ₽", "Есть доступ"], ["Подтверждаем восстановление", "Проверяем выгрузку для бонусов и передаём время среза аналитику. До открытия магазина остаётся восемь минут.", "07:49", "Проверка выдачи", "07:52 · сообщение", "8 минут"]];
  const experiment = ["На что хватит оставшегося времени", "Сейчас 07:36. На каждый день уходит шесть минут, сверка занимает пять минут на весь выбранный набор, переключение две, проверка чтения и сообщение три. Выберите следующий шаг.", ["Операция", "Минут", "Готово к"], [["Один день со сверкой", [["Расчёт", "6", "07:42"], ["Сверка", "5", "07:47"], ["Переход", "2", "07:49"], ["Подтверждение", "3", "07:52"]], "Запас 8 минут", "Только один день зависит от потерянного файла. При заданных условиях весь план помещается до открытия."], ["Вся неделя по очереди", [["Расчёт", "42", "08:18"], ["Сверка", "5", "08:23"], ["Переход", "2", "08:25"], ["Подтверждение", "3", "08:28"]], "Опоздание на 28 минут", "Остальные шесть дней уже сверены и не зависят от воскресенья. Их повтор не даёт дополнительных гарантий в этом сценарии."], ["Проверить только итог", [["Расчёт", "6", "07:42"], ["Сумма", "1", "07:43"], ["Переход", "2", "07:45"], ["Подтверждение", "3", "07:48"]], "Подмена ключа не замечена", "Выиграли четыре минуты. При замене нулевого заказа чужим номером итог останется 6 500 ₽. Открывать такую версию нельзя."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "9.4";
  const parts = [{"n": "01", "name": "Обнаружение", "s": [0, 1]}, {"n": "02", "name": "Границы", "s": [2, 3]}, {"n": "03", "name": "Пересчёт", "s": [4, 5]}, {"n": "04", "name": "Подтверждение", "s": [6, 7]}];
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
const workshop={
 title:"Успеет ли новая версия к восьми",
 hint:"Меняйте время поиска, стоимость пересчёта и исход проверки. Найдите самый поздний момент начала работы, при котором успеете повторить расчёт и сохранить все проверки.",
 controls:[["search","Поиск пропуска",14,0,35,1,"мин"],["build","Сборка версии",6,2,15,1,"мин"],["again","Первая сверка нашла подмену номера",false],["race","За это время сменился выпуск",false]],
 render(v,u){
  const stages=[["Остановка",4,"muted"],["Поиск",v.search,"gold"],["Расчёт",v.build,"blue"],["Проверка",5,"teal"]];
  if(v.again)stages.push(["Повтор",v.build+5,"red"]);
  stages.push(["Переключение",2,"blue"]);
  if(!v.race)stages.push(["Чтение",3,"teal"]);
  const total=stages.reduce((a,r)=>a+r[1],0),free=42-total;
  function clock(m){const t=438+m;return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")}
  const latest=42-(v.build+5)*(v.again?2:1)-5;
  return {view:u.stack(stages)+u.line([["07:18","Остановить выдачу","muted"],[clock(4+v.search),"Вход найден, можно считать","blue"],[clock(total),v.race?"Указатель изменён другим запуском":"Подтверждение и сообщение",v.race||free<0?"red":"teal"]]),
   result:v.race?"Пауза в "+clock(total)+" · срок уточняется":clock(total)+(free>=0?" · запас "+free+" мин":" · опоздание "+(-free)+" мин"),
   why:v.race?"Не заменяйте незнакомую версию. Прочитайте её и выясните, что уже получил аналитик.":"Последний момент для начала расчёта — "+clock(latest)+". "+(v.again?"В стоимость повтора входят и сборка, и повторная сверка. ":"Первая проверка успешна. ")+(free<0?"Предупредите о задержке.":"До подтверждения начисления приостановлены."),
   tone:v.race?"warn":free<0?"bad":"ok"};
 },
 tests:[[{},"07:52"],[{again:true},"08:03"],[{again:true,search:11},"08:00"],[{race:true},"Пауза в 07:49"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене на экране оставили 9 360 ₽?", "opts": [["Это правильная сумма на начало 12 марта"], ["Это проверенная версия с прежней границей", 1], ["Сегодня все заказы оплачены"]], "why": "Для старого среза сумма подтверждена. Утренний выпуск с отменой ещё требовал проверки."},
    q2: {"sec": "method", "q": "Что выявит подмену отменённого заказа другим нулевым?", "opts": [["Только общая сумма"], ["Сравнение количества файлов"], ["Сверка множества номеров", 1]], "why": "Сумма и число строк не изменятся. В списке ключей один номер исчезнет, появится другой."},
    q3: {"sec": "code", "q": "Зачем проверять прежнюю версию при переключении?", "opts": [["Чтобы заметить чужое обновление", 1], ["Чтобы ускорить чтение файла"], ["Чтобы отменить скидку"]], "why": "Если другой выпуск уже изменил указатель, условие не совпадёт. Нужно проверить число обновлённых строк.", "code": "update active set rev=? where rev=?", "lang": "sql"},
    q4: {"sec": "method", "q": "Какое сообщение подходит до выяснения причины?", "opts": [["Точную догадку о виновном отделении"], ["Границу проверенных данных, ограничение и время связи", 1], ["Обещание исправить всё за минуту"]], "why": "Читателю нужно принять решение. Непроверенные объяснения и неподтверждённый срок могут ввести его в заблуждение."},
    q5: {"sec": "method", "q": "Что осталось проверить после смены указателя?", "opts": [["Только скорость записи"], ["Ничего, команда завершилась"], ["Чтение обычным пользователем и зависимую выдачу", 1]], "why": "Успешное изменение в базе не гарантирует доступ отчёта, обновление копии и получение нового файла."}
  };
  window.PAGE = {
    id:"de-9-4", short:"DE-09", title:"Как восстановить отчёт после сбоя", where:"модуль «Дата инженерия», тема 09 «Качество данных и разбор инцидентов», страница 9.4",
    aiData:"Опись обещает три части за 8 марта. У каждого отделения один заказ. У севера есть 1082 с оплатой 2 040 ₽. У юга есть 1017, его отменили, вклад в сумму равен нулю. Для сайта ожидается заказ 1068 с оплатой 4 460 ₽. В утренней сборке присутствуют только север и юг.",
    scene: {parts, mount, info:"Восстановление отчёта", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Вчерашняя версия за 8 марта показывает 9 360 ₽. Она проверена на момент до начала 11 марта. С тех пор отменили покупку на 2 860 ₽, поэтому выдавать вчерашний результат за свежий нельзя. Утреннюю версию на начало 12 марта тоже пока открывать нельзя, поскольку она расходится с контролем."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\nfrom pathlib import Path\nfrom tempfile import TemporaryDirectory\nfrom contextlib import closing\n\ncontrol = {1082: 2040, 1017: 0, 1068: 4460}\nparts = {\"north\", \"south\", \"web\"}\n\ndef prepare(db, rows):\n    if {p for p, _, _ in rows} != parts or len(rows) != len(parts):\n        return \"incomplete\"\n    values = {i: amount for _, i, amount in rows}\n    if len(values) != len(rows) or values != control:\n        return \"bad keys or amounts\"\n    total = sum(values.values())\n    assert total == 6500\n    with db:\n        db.execute(\"insert into versions values (2,'2026-03-12',?)\", (total,))\n    return \"ready\"\n\ndef switch(db, old, new):\n    with db:\n        cur = db.execute(\"update active set rev=? where rev=?\", (new, old))\n        if cur.rowcount != 1:\n            raise ValueError(\"another release\")\n\ndef read(path):\n    with closing(sqlite3.connect(path.as_uri() + \"?mode=ro\", uri=True)) as ro:\n        return ro.execute(\"select cut, amount from report\").fetchone()\n\nwith TemporaryDirectory() as tmp:\n    path = Path(tmp) / \"training.sqlite\"\n    with closing(sqlite3.connect(path)) as db:\n        db.execute(\"pragma foreign_keys=on\")\n        db.executescript(\"\"\"\n        create table versions(rev int primary key, cut text, amount int);\n        insert into versions values (1,'2026-03-11',9360);\n        create table active(rev int references versions);\n        insert into active values (1);\n        create view report as select '2026-03-08' day, cut, amount\n          from versions join active using(rev);\n        \"\"\")\n        good = [(\"north\",1082,2040), (\"south\",1017,0), (\"web\",1068,4460)]\n        wrong = [good[0], (\"south\",9999,0), good[2]]\n        for rows in [good[:2], wrong, good]:\n            print(prepare(db, rows), read(path))\n            assert read(path)[1] == 9360\n        for old, new, expected in [(1,2,6500), (2,1,9360)]:\n            switch(db, old, new)\n            print(\"active\", new, read(path))\n            assert read(path)[1] == expected", "out": "incomplete ('2026-03-11', 9360)\nbad keys or amounts ('2026-03-11', 9360)\nready ('2026-03-11', 9360)\nactive 2 ('2026-03-12', 6500)\nactive 1 ('2026-03-11', 9360)"}}, glossary:{"word1": {"t": "Инцидент", "en": "Incident", "d": "Нарушение ожидаемого качества или доступности, при котором требуется согласованная реакция команды."}, "word2": {"t": "Транзакция", "en": "Transaction", "d": "Группа операций с возможностью подтвердить изменения или отменить их вместе."}, "word3": {"t": "Точка сохранения", "en": "Savepoint", "d": "Метка внутри транзакции для возврата части сделанных изменений."}, "word4": {"t": "Разбор", "en": "Postmortem", "d": "Анализ обстоятельств происшествия, последствий, обнаружения и мер против повтора."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["release.sql", "Учебная роль, представление и обратимое переключение в PostgreSQL 17"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-9-4-report-recovery.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как восстановить отчёт после сбоя». Задание — В 07:47 сверка завершилась, но после переключения роль читателя не может открыть отчёт. У старого выпуска доступ проверен. Сформулируйте ближайшие действия и сообщение к 07:52. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «На что хватит оставшегося времени». Сравни условия «Один день со сверкой» и «Проверить только итог». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как восстановить отчёт после сбоя» есть раздел «Что записать после восстановления». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
