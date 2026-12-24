(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Календарь", "Ожидаются все дни со второго по восьмое число включительно. Сначала ничего не предполагаем об успехе.", "2–8 марта", "Список дат", "7 ключей", "7 дней"], ["Состояния", "Журнал содержит четыре успеха и одно неуспешное завершение. Двух записей нет.", "5 запусков", "Сравнить с календарём", "Нет 3 и 5 марта", "2 пропуска"], ["Ошибка воскресенья", "В рабочей таблице сохранилась предварительная сумма. Подтверждения нет, поэтому дату включаем в план.", "8 марта", "failed", "9 360 ₽ до сверки", "1 ошибка"], ["Политика", "Для режима failed подходят пропуски и неуспешные работы. Повтор четырёх успехов не требуется.", "2 пропуска", "Добавить 8 марта", "3, 5, 8 марта", "3 запуска"], ["Первая пара", "Два доступных чтения занимают четыре минуты. Получаем вторник и четверг.", "3 и 5 марта", "400 + 600", "1 000 ₽", "4 минуты"], ["Замена строки", "Воскресенье занимает ещё четыре минуты. Заменяем прежнюю сумму, сохраняя ключ.", "8 марта", "9 360 → 6 500", "Одна строка", "8 минут всего"], ["Сверка недели", "Суммы первых шести дней дают 3 300 ₽. Все семь ключей на месте.", "3 300 ₽", "Плюс 6 500 ₽", "7 дней", "9 800 ₽"], ["Повтор", "Та же поставка обработана ещё раз для проверки записи. Число строк и значения не меняются.", "3, 5, 8 марта", "Повторная запись", "7 ключей", "9 800 ₽"]];
  const experiment = ["Сколько чтений потребуется", "Поменяйте режим и допустимое число одновременных работ. В расчёте одно чтение занимает четыре минуты, дополнительных задержек нет.", ["Параметр", "Значение"], [["none · два места", [["Даты", "3 и 5 марта"], ["Чтений", "2"], ["Время", "4 мин"]], "Воскресенье не исправлено", "Добавлены только пропуски. Ошибка 8 марта требует отдельного решения."], ["failed · одно место", [["Даты", "3, 5, 8 марта"], ["Чтений", "3"], ["Время", "12 мин"]], "Три последовательных чтения", "Все нужные дни восстановлены ценой трёх последовательных обращений."], ["failed · два места", [["Даты", "3, 5, 8 марта"], ["Чтений", "3"], ["Время", "8 мин"]], "Две очереди работы", "Сначала пара, затем оставшийся день. В примере это самый быстрый вариант полного восстановления."], ["completed · два места", [["Даты", "2–8 марта"], ["Чтений", "7"], ["Время", "16 мин"]], "Четыре лишних чтения", "Повторили также четыре подтверждённых ответа. При изменении формулы такая работа могла бы понадобиться."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "8.3";
  const parts = [{"n": "01", "name": "Журнал", "s": [0, 1]}, {"n": "02", "name": "Выбор", "s": [2, 3]}, {"n": "03", "name": "Нагрузка", "s": [4, 5]}, {"n": "04", "name": "Сверка", "s": [6, 7]}];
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
 title:"В какой очереди неделя восстановится раньше",
 hint:"Сравните два направления обработки при двух местах и двенадцатиминутном воскресенье. Найдите момент готовности каждого дня.",
 controls:[
  ["policy","Какие дни брать","failed",[["none","Пропуски"],["failed","И ошибки"],["completed","Все завершённые и пропуски"]]],
  ["slots","Мест для догрузки",2,1,2,1],
  ["long","Чтение 8 марта",4,4,20,2,"мин"],
  ["reverse","Начать с конца недели",false]
 ],
 render(v,u){
  const states=["ok","absent","ok","absent","ok","ok","failed"];
  const days=states.map((status,i)=>({day:i+2,status})).filter(x=>x.status==="absent"||x.status==="failed"&&v.policy!=="none"||v.policy==="completed");
  if(v.reverse)days.reverse();
  const free=Array(v.slots).fill(0),jobs=[];
  for(const {day} of days){
   const start=Math.min(...free),place=free.indexOf(start),end=start+(day===8?v.long:4);
   free[place]=end;jobs.push({day,place,start,end});
  }
  const length=Math.max(...free),last=jobs.find(j=>j.day===8);
  const tracks=free.map((time,i)=>'<div style="margin:.6rem 0"><b style="font-size:13px">Место '+(i+1)+'</b><div style="position:relative;height:32px;background:var(--line)">'+jobs.filter(j=>j.place===i).map(j=>'<div style="background:'+(j.day===8?"#945c18":j.day%2?"#246b68":"#3e6487")+';border-right:2px solid var(--paper);position:absolute;display:grid;place-items:center;height:100%;box-sizing:border-box;color:#fff;left:'+(j.start/length*100)+'%;width:'+((j.end-j.start)/length*100)+'%">'+j.day+'</div>').join("")+'</div></div>').join("");
  return {result:"Чтений "+days.length+" · окончание через "+length+" мин",
   tone:last?"ok":"warn",why:"Номера на полосах обозначают дни марта. "+(last?"Воскресенье готово через "+last.end+" мин. Длительность всех чтений в сумме "+free.reduce((a,b)=>a+b,0)+" мин.":"За 8 марта уже была неудачная попытка. Одних пропусков для восстановления недостаточно."),
   view:tracks+u.table(["День","Место","Минуты"],jobs.map(j=>[j.day+" марта",j.place+1,j.start+"–"+j.end]),jobs.flatMap((j,i)=>j.day===8?[i]:[]))};
 },
 tests:[[{},"3 · окончание через 8"],[{long:12},"через 16"],[{long:12,reverse:true},"через 12"],[{long:12,slots:1},"через 20"],[{policy:"none"},"2 · окончание через 4"],[{policy:"completed"},"7 · окончание через 16"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему при двух пропусках в сцене выбраны три даты?", "opts": [["Добавили неуспешное воскресенье", 1], ["Каждая пропущенная дата требует повтора соседней"], ["У недели восемь дней"]], "why": "Отсутствовали вторник и четверг, а воскресенье завершилось ошибкой. Подтверждения для него нет."},
    q2: {"sec": "method", "q": "Какой режим допустит повтор прежних успехов?", "opts": [["none"], ["completed", 1], ["failed"]], "why": "Режим completed охватывает и успешные завершения. Активный запуск при этом не дублируется."},
    q3: {"sec": "code", "q": "Что произойдёт с прежней суммой при совпадении даты?", "opts": [["Обе суммы сложатся"], ["Вставятся две строки"], ["Старая сумма заменится новой", 1]], "why": "В присваивании взято значение из поступающей строки, а ключ дня уникален.", "code": "on conflict(day) do update set amount=excluded.amount", "lang": "sql"},
    q4: {"sec": "method", "q": "Когда работа в обратном порядке рискованна?", "opts": [["При независимых файлах"], ["При общем указателе последнего дня", 1], ["Когда дни названы числами"]], "why": "Переход общего указателя вперёд может скрыть ещё не обработанные даты."},
    q5: {"sec": "method", "q": "Гарантирует ли предел двух запусков не более двух запросов от всей системы?", "opts": [["Нет, возможны другие работы и параллельные задачи", 1], ["Да, даже при двух графах"], ["Да, если данные лежат в CSV"]], "why": "Предел применяется к историческим запускам. Источник могут читать и другие задачи."}
  };
  window.PAGE = {
    id:"de-8-3", short:"DE-08", title:"Как восстановить пропущенные дни", where:"модуль «Дата инженерия», тема 08 «Оркестрация в Airflow», страница 8.3",
    aiData:"В учебном журнале 2, 4, 6 и 7 марта завершены успешно. Их суммы равны 300, 500, 700 и 800 ₽. За 3 и 5 марта запусков нет. Расчёт за 8 марта остановился после записи предварительной суммы 9 360 ₽. Успешного подтверждения этого дня нет. Предварительное значение хранится в рабочей таблице, которая ещё не открыта читателям.",
    scene: {parts, mount, info:"Догрузка прошлых дней", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Со 2 по 8 марта в календаре магазина семь дней. В журнале Airflow вы нашли пять запусков. Одна из этих пяти работ закончилась ошибкой. Если создать только недостающие запуски, один день так и останется без проверенного результата."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Команды Bash", "lang": "bash", "code": "airflow backfill create --dag-id shop_week --from-date 2026-03-02T00:00:00+00:00 --to-date 2026-03-08T00:00:00+00:00 --reprocess-behavior failed --max-active-runs 2 --dry-run"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\nexpected = {2:300, 3:400, 4:500, 5:600, 6:700, 7:800, 8:6500}\nstates = {2:\"success\", 4:\"success\", 6:\"success\", 7:\"success\", 8:\"failed\"}\npolicies = {\n    \"none\": {None},\n    \"failed\": {None, \"failed\"},\n    \"completed\": {None, \"failed\", \"success\"},\n}\nplans = {}\nfor name, allowed in policies.items():\n    days = [day for day in expected if states.get(day) in allowed]\n    plans[name] = days\n    print(name, days, \"minutes\", 4 * ((len(days) + 1) // 2))\n\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"create table daily(day int primary key, amount int not null)\")\ninitial = [(d, expected[d]) for d, s in states.items() if s == \"success\"]\ndb.executemany(\"insert into daily values (?,?)\", initial + [(8,9360)])\nassert plans[\"failed\"] == [3,5,8]\nfor _ in range(2):\n    with db:\n        db.executemany(\"\"\"\n            insert into daily values (?,?)\n            on conflict(day) do update set amount=excluded.amount\n        \"\"\", [(day, expected[day]) for day in plans[\"failed\"]])\n    rows = list(db.execute(\"select * from daily order by day\"))\n    assert rows == sorted(expected.items())\n    print(len(rows), sum(v for _, v in rows))", "out": "none [3, 5] minutes 4\nfailed [3, 5, 8] minutes 8\ncompleted [2, 3, 4, 5, 6, 7, 8] minutes 16\n7 9800\n7 9800"}}, glossary:{"word1": {"t": "Логическая дата", "en": "Logical date", "d": "Метка интервала запуска, по которой в примере выбирается день поставки."}, "word2": {"t": "Исторический пересчёт", "en": "Backfill", "d": "Явный запуск расчёта на заданном прошлом диапазоне."}, "word3": {"t": "Пул ресурсов", "en": "Pool", "d": "Общий набор мест для задач, доступ к которым требуется ограничить."}, "word4": {"t": "Ключ дня", "en": "Day key", "d": "Идентификатор единственной строки результата за день."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["week_dag.py", "Календарное расписание для учебного DAG на Airflow 3.1.5"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-8-3-airflow-backfill.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как восстановить пропущенные дни». Задание — Перед началом работы запуск за 5 марта уже поставили в очередь. Какие даты добавит режим failed? Сколько проверок по дням останется перед выдачей всей недели? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько чтений потребуется». Сравни условия «none · два места» и «completed · два места». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как восстановить пропущенные дни» есть раздел «Чего не видно по семи успешным отметкам». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
