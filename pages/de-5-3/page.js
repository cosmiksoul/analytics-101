(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Первый номер", "Самым ранним виден заказ 1082. Пока он только создан.", "Старт (−1, 0)", "Взять одну строку", "(20, 1082)", "created"], ["Одинаковое время", "В минуту 100 видны два заказа. По номеру первым идёт 1017.", "(20, 1082)", "Сортировка по паре", "(100, 1017)", "2 заказа"], ["Ошибка одного времени", "Если продолжать строго после минуты 100, второй оплаченный заказ той же минуты останется в источнике.", "Время 100", "Искать время > 100", "Пустой ответ", "Пропуск 1068"], ["Читаем по паре", "При равенстве времени сравниваем номера. В приёмнике теперь все три текущие записи.", "(100, 1017)", "1068 больше 1017", "(100, 1068)", "3 заказа"], ["Поздняя оплата", "Источник показывает обновлённый 1082 с отметкой 75. По этому заказу раньше видели только 20.", "1082 · created", "20 → 75", "1082 · paid", "Позади на 25"], ["Узкое окно", "Отступим на двадцать минут. Две известные записи попадут в выборку, а новое состояние 1082 останется за ней.", "100 − 20", "После (80, 0)", "1017 и 1068", "1 расхождение"], ["Точная граница", "Нулевой номер меньше любого реального. После пары (75, 0) видна вся минута 75.", "100 − 25", "После (75, 0)", "1082, 1017 и 1068", "1082 исправлен"], ["Полная сверка", "У обоих наборов одинаковые номера, статусы и времена. Контрольная точка не отступила.", "src и dst", "Сравнить по id", "(100, 1068)", "0 расхождений"]];
  const experiment = ["Сколько минут перечитать", "Перед каждым вариантом в приёмнике уже есть исходные три строки. Сравните начало окна и отставание нового состояния. У последнего опыта другая отметка обновления.", ["Окно", "Минута начала", "Версия 1082"], [["Строго вперёд", [["0 минут", "После пары 100", "Осталась 20"], ["Источник", "75", "Нужна 75"]], "1 расхождение", "Даже корректная пара не вернёт позднее изменение за границей."], ["Окно 20", [["20 минут", "80", "Осталась 20"], ["Источник", "75", "Нужна 75"]], "Не хватило 5 минут", "Два оплаченных заказа минуты 100 попадут в повтор, а изменение 1082 не пройдёт."], ["Окно 25", [["25 минут", "75", "Принята 75"], ["Источник", "75", "Нужна 75"]], "Копии совпали", "Старт после пары (75 и 0) охватывает все положительные номера в минуту 75."], ["Окно 30", [["30 минут", "70", "Принята 75"], ["Источник", "75", "Нужна 75"]], "Копии совпали", "Запас пять минут. Три записи прочитаны, новая версия одна."], ["Оплата в минуту 69", [["30 минут", "70", "Осталась 20"], ["Источник", "69", "Нужна 69"]], "Не хватило минуты", "При большем отставании того же окна в полчаса недостаточно."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "5.3";
  const parts = [{"n": "01", "name": "Две метки", "s": [0, 1]}, {"n": "02", "name": "Граница", "s": [2, 3]}, {"n": "03", "name": "Задержка", "s": [4, 5]}, {"n": "04", "name": "Сверка", "s": [6, 7]}];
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
 title:"Где осталось расхождение с источником",
 hint:"Отключите перекрытие. Сравните способы продолжения после 1017. Может ли повторное окно исправить сразу две ошибки?",
 controls:[
  ["mode","Дочитать первую поставку","pair",[["pair","По времени и номеру"],["time","Только по времени"]]],
  ["delay","Отставание обновления 1082",25,1,60,1,"мин"],
  ["window","Перечитать до границы",20,0,60,1,"мин"]
 ],
 render(v,u){
  const src=[[100,1017,"paid"],[100,1068,"paid"],[100-v.delay,1082,"paid"]].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const dst=new Map([[1082,[20,"created"]],[1017,[100,"paid"]]]);
  const extra=src.filter(([t,k])=>t>100||(v.mode==="pair"&&t===100&&k>1017));
  const apply=([t,k,s])=>{if(!dst.has(k)||dst.get(k)[0]<t)dst.set(k,[t,s]);};
  extra.forEach(apply);
  const after=dst.has(1068);
  const replay=v.window?src.filter(([t])=>t>=100-v.window):[];
  replay.forEach(apply);
  const diff=src.filter(([t,k,s])=>!dst.has(k)||dst.get(k)[0]!==t||dst.get(k)[1]!==s);
  const log=[
   ["Первый проход",after?"Взяли (100, 1068)":"Из двух записей минуты 100 сохранили только 1017",after?"teal":"gold"],
   ["Опоздание","Заказ 1082 обновлён в минуту "+(100-v.delay),"blue"],
   ["Повтор",v.window?"С минуты "+(100-v.window)+" взяты "+replay.map(r=>r[1]).join(", "):"Окно отключено","gold"]
  ];
  return {
   result:"Расхождений "+diff.length+", в окне прочитано строк "+replay.length,
   why:(after?"Номер 1068 получен по паре. ":dst.has(1068)?"Пропуск 1068 скрыт повторным чтением окна. ":"1068 потерян на границе 100. ")+(v.window>=v.delay?"Минута обновления 1082 вошла в интервал.":"Чтобы увидеть 1082, добавьте к окну ещё "+(v.delay-v.window)+" мин."),
   view:u.line(log)+u.table(["Заказ","В источнике","В копии"],src.map(([t,k,s])=>[k,t+" · "+s,dst.has(k)?dst.get(k).join(" · "):"Нет"]),src.flatMap((r,i)=>diff.includes(r)?[i]:[])),
   tone:diff.length?"bad":!after?"warn":"ok"
  };
 },
 tests:[[{},"Расхождений 1, в окне прочитано строк 2"],[{mode:"time",window:0},"Расхождений 2"],[{mode:"time",window:5},"Расхождений 1"],[{mode:"time",window:25},"Расхождений 0"],[{delay:31,window:30},"Расхождений 1"],[{delay:60,window:60},"Расхождений 0"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене сравнение по одному времени потеряло 1068?", "opts": [["Его номер меньше 1017"], ["Время равно уже сохранённым 100", 1], ["У него отсутствует статус"]], "why": "При строгом сравнении равное время не проходит. Номер больше 1017, статус известен."},
    q2: {"sec": "code", "q": "Какая пара следует за (100, 1017) при указанной сортировке?", "opts": [["Пара (75, 1082)"], ["Пара (100, 1001)"], ["Пара (100, 1068)", 1]], "why": "У первой меньше время, у второй при равном времени меньше номер. Подходит только третья.", "code": "ORDER BY updated_at, id", "lang": "python"},
    q3: {"sec": "code", "q": "Что делает high при повторном чтении более старой пары?", "opts": [["Сохраняет прежнюю верхнюю границу", 1], ["Сбрасывается к нулю"], ["Присваивает заказу статус paid"]], "why": "Сравниваются только пары. Большая прежняя пара сохранится, а запись статуса выполняется отдельно.", "code": "high = max(high, cursor)", "lang": "python"},
    q4: {"sec": "method", "q": "Какая ширина в примере впервые захватила минуту 75?", "opts": [["20 минут"], ["25 минут", 1], ["Только 30 минут"]], "why": "Разница равна 25. Благодаря номеру 0 в начальной паре точная нижняя минута включена."},
    q5: {"sec": "method", "q": "Что не обнаружится при сравнении только числа ключей?", "opts": [["Отсутствие одного заказа без замены"], ["Дополнительный заказ без других правок"], ["Переход 1082 из created в paid", 1]], "why": "При смене значения ключи сохраняются. Два других случая меняют число строк."},
    q6: {"sec": "method", "q": "У одного заказа две версии с одинаковым временем. Как их упорядочить?", "opts": [["Запросить возрастающий номер версии у источника", 1], ["Сортировать статусы по алфавиту"], ["Ещё раз добавить тот же номер заказа"]], "why": "У обеих строк совпали время и номер. Алфавит не описывает последовательность событий."}
  };
  window.PAGE = {
    id:"de-5-3", short:"DE-05", title:"Инкрементальная загрузка", where:"модуль «Дата инженерия», тема 05 «Как получать изменения из источников», страница 5.3",
    aiData:"Упражнение устроено как отдельная копия магазина. Чтобы считать интервалы в уме, время `updated_at` записано в минутах от полуночи одного дня. Например, 20 означает 00:20, а 100 — 01:40. Это искусственные отметки обновления для нашего опыта. Они отличаются от времени оплаты в журнале первой главы.",
    scene: {parts, mount, info:"Инкрементальная загрузка", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Магазин готов отдать все заказы, изменившиеся после заданного момента. Если принимать по одной строке и запоминать только время последней, что станет со вторым заказом той же минуты? А если заказ впервые станет доступен с отметкой на полчаса раньше?"},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT updated_at, id, status\nFROM src\nWHERE (updated_at, id) > (100, 1017)\nORDER BY updated_at, id\nLIMIT 1"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nCREATE TABLE src(id INTEGER PRIMARY KEY, updated_at INTEGER NOT NULL, status TEXT NOT NULL);\nCREATE TABLE dst(id INTEGER PRIMARY KEY, updated_at INTEGER NOT NULL, status TEXT NOT NULL);\nCREATE TABLE state(t INTEGER NOT NULL, k INTEGER NOT NULL);\nINSERT INTO state VALUES (-1,0);\nINSERT INTO src VALUES\n (1082,20,'created'), (1017,100,'paid'), (1068,100,'paid');\n\"\"\")\n\ndef position():\n    return db.execute(\"SELECT t,k FROM state\").fetchone()\n\ndef sync(overlap=0):\n    high = position()\n    cursor = (high[0]-overlap, 0) if overlap else high\n    read = []\n    while True:\n        row = db.execute(\"\"\"\n            SELECT updated_at,id,status FROM src\n            WHERE (updated_at,id) > (?,?)\n            ORDER BY updated_at,id LIMIT 1\n        \"\"\", cursor).fetchone()\n        if row is None:\n            return read\n        t, k, status = row\n        cursor = t, k\n        high = max(high, cursor)\n        with db:\n            db.execute(\"\"\"\n                INSERT INTO dst(id,updated_at,status) VALUES (?,?,?)\n                ON CONFLICT(id) DO UPDATE SET\n                    updated_at=excluded.updated_at, status=excluded.status\n                WHERE excluded.updated_at > dst.updated_at\n            \"\"\", (k, t, status))\n            db.execute(\"UPDATE state SET t=?,k=?\", high)\n        read.append(k)\n\ndef diff():\n    source = {k: (t, status) for k, t, status in db.execute(\"SELECT * FROM src\")}\n    target = {k: (t, status) for k, t, status in db.execute(\"SELECT * FROM dst\")}\n    return sorted(k for k in source.keys() | target.keys()\n                  if source.get(k) != target.get(k))\n\nprint(\"Первый проход:\", sync(), position())\nassert position() == (100, 1068) and diff() == []\nwith db:\n    db.execute(\"UPDATE src SET updated_at=75,status='paid' WHERE id=1082\")\nfor width in (0, 20, 25, 30):\n    print(\"Окно:\", width, \"прочитали:\", sync(width), \"расхождения:\", diff())\n    assert diff() == ([1082] if width < 25 else [])\nassert position() == (100, 1068)", "out": "Первый проход: [1082, 1017, 1068] (100, 1068)\nОкно: 0 прочитали: [] расхождения: [1082]\nОкно: 20 прочитали: [1017, 1068] расхождения: [1082]\nОкно: 25 прочитали: [1082, 1017, 1068] расхождения: []\nОкно: 30 прочитали: [1082, 1017, 1068] расхождения: []"}}, glossary:{"word1": {"t": "Инкрементальная загрузка", "en": "Incremental load", "d": "Перенос изменений относительно сохранённого ранее состояния."}, "word2": {"t": "Граница чтения", "en": "High-water mark", "d": "Наибольшая обработанная позиция в согласованном порядке."}, "word3": {"t": "Перекрытие", "en": "Overlap", "d": "Интервал перед сохранённой позицией, который читают повторно."}, "word4": {"t": "UPSERT", "en": "Upsert", "d": "Вставка новой строки либо обновление существующей при конфликте ключа."}, "word5": {"t": "Сверка", "en": "Reconciliation", "d": "Сопоставление исходных и полученных записей по ключам и значениям."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["read.sql", "Чтение по паре полей и повторный захват окна в PostgreSQL 16"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-5-3-incremental-load.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Инкрементальная загрузка». Задание — Измените запоздавшую отметку с 75 на 69. Перепишите список окон и условие в проверке так, чтобы увидеть последний неудачный и первый успешный проходы. Какая общая позиция сохранится после них? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько минут перечитать». Сравни условия «Строго вперёд» и «Оплата в минуту 69». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Инкрементальная загрузка» есть раздел «Чем проверить полноту копии». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
