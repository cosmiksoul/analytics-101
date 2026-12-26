(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Первое сообщение", "В сохранённой копии графика воскресная сумма ниже кассовой. Уточняем дату и выпуск.", "8 марта", "dashboard · v1", "2 486 ₽", "Старая копия"], ["Ищем выпуск", "У завершившейся работы report указан конкретный вход. Текущий график мог читать уже другой файл.", "dashboard · v1", "report", "daily · v1", "8 марта"], ["Возвращаемся к файлу", "У записи создания дневного результата находим имя исходной поставки. Отдельно открываем её содержимое.", "daily · v1", "aggregate", "raw · v1", "Первая поставка"], ["Находим расхождение", "По заказу 1068 значение в первом файле уже неверно. Чек кассы поможет измерить разницу.", "4 460 ₽", "Минус 446 ₽", "4 014 ₽", "Потерян ноль"], ["Ищем читателей", "Первую дневную сводку использовали два выпуска. Один из них ещё не фигурировал в обращении.", "daily · v1", "report и rewards", "График и бонусы", "2 получателя"], ["Проверяем соседний день", "Другой запуск той же программы работал с независимым файлом понедельника. Ошибочная версия не участвовала.", "9 марта", "Отдельный raw", "700 ₽", "Вне цепочки"], ["Смотрим текущий экран", "График уже построили по второму файлу за воскресенье. В сохранённой копии остались данные из первого файла.", "raw · v2", "daily · v2", "dashboard · v2", "6 500 ₽"], ["Остаётся ведомость", "В реестре нет второй версии для лояльности. Нужен новый выпуск и проверка получения.", "bonus · v1", "Кому сообщить", "Отдел лояльности", "1 текущий файл"]];
  const experiment = ["Кому придётся сообщить о проблеме", "Выберите исходный файл, который считаете ошибочным. Посмотрите на все результаты и отдельно на текущие версии читателей.", ["Выход", "Версия", "Состояние"], [["8 марта · v1", [["Сводка", "08 v1", "Заменена"], ["График", "08 v1", "Архив"], ["Бонусы", "08 v1", "Текущая"]], "3 результата, 1 текущий отчёт", "Первую копию читали два отдела. В реестре у команды лояльности пока остаётся старая версия."], ["9 марта · v1", [["Сводка", "09 v1", "Текущая"], ["График", "09 v1", "Текущий"]], "2 результата, 1 текущий отчёт", "Для понедельника в журнале нет выпуска бонусов. Проверять воскресенье по этой цепочке оснований нет."], ["8 марта · v2", [["Сводка", "08 v2", "Текущая"], ["График", "08 v2", "Текущий"]], "2 результата, 1 текущий отчёт", "Если дефект во второй поставке, он попадёт в текущий график. Ведомость всё ещё читает первую версию."]]];
  const parts = [{"n": "01", "name": "Жалоба", "s": [0, 1]}, {"n": "02", "name": "Обратный путь", "s": [2, 3]}, {"n": "03", "name": "Последствия", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, gold, red, dim, txt, graph}) => {
    const current=k>=6, c=current?mint:red;
    return graph([[70,43,current?'raw v2':'raw v1',101,k>=2?c:dim],[193,129,current?'daily v2':'daily v1',123,k?c:dim],
      [324,45,'dashboard',141,c],[321,218,'bonus · v1',130,k>=4?gold:dim],[69,218,'9 марта',109,k===5?blue:dim]],
      [[0,1,k>=2?c:null],[1,2,k?c:null],[1,3,k>=4?gold:null]])+
      txt(70,86,current?'4 460 ₽':k>=3?'446 ₽':'',17,c)+txt(325,86,current?'6 500 ₽':'2 486 ₽',16,c)+
      (k===5?txt(69,177,'700 ₽',17,blue):k===7?txt(321,176,'Сообщить',16,gold):'');
  }, [0,3]);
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
 title:"Кто всё ещё читает ошибочный выпуск",
 hint:"Выберите активную версию у обоих получателей. Уберите запись о запуске и проверьте, можно ли закрыть расследование, если подтверждённых ошибок больше нет.",
 controls:[["report","График","v2",[["v1","Первый"],["v2","Исправленный"]]],["bonus","Бонусы","v1",[["v1","Первый"],["v2","Исправленный"]]],["blind","Потеряно завершение задачи для бонусов",false],["extra","Добавить итог за два дня из первой сводки",false]],
 render(v,u){
   const dirs={v1:2486,v2:6500},paths=[["График",v.report,0],["Бонусы",v.blind?null:v.bonus,0]];
   if(v.extra)paths.push(["Два дня","v1",700]);
   const known=paths.filter(x=>x[1]==="v1"),unknown=paths.filter(x=>!x[1]).length;
   const nodes=paths.map(([name,src,a])=>[name,!src?"Вход неизвестен":src+" → "+u.num(dirs[src]+a)+" ₽",!src?"gold":src==="v1"?"red":"teal"]);
   const edge=(y,c)=>'<path d="M104 56 H146 V'+y+' H203" fill="none" stroke="var(--'+c+')" stroke-width="2"/><circle cx="204" cy="'+y+'" r="4" fill="var(--'+c+')"/>';
   const graph='<svg aria-label="Пути от ошибочной сводки к текущим получателям" role="img" viewBox="0 0 360 114" width="100%" style="max-height:156px"><rect x="2" y="34" rx="7" width="102" height="44" fill="var(--bad-soft)"/><text x="53" y="60" text-anchor="middle" font-size="14" fill="var(--bad)">2 486 ₽ · v1</text>'+
   paths.map(([n,s],i)=>{const y=paths.length===3?20+i*36:34+44*i;return (s==="v1"?edge(y,"bad"):"")+'<text x="216" y="'+(y+5)+'" font-size="15" fill="var(--'+(!s?"warn":s==="v1"?"bad":"accent")+')">'+n+" · "+(s||"?")+"</text>"}).join("")+'</svg>';
   return {view:graph+u.line(nodes),result:"Затронуто — "+known.length+" · неизвестно — "+unknown,
    why:(known.length?"Нужен пересчёт для получателей — "+known.map(x=>x[0].toLowerCase()).join(", ")+". ":"По известным путям старая сумма до читателей не дошла. ")+(unknown?"Для бонусов сначала найдите вход пропущенного запуска.":"Историю старых выгрузок всё равно нужно сохранить."),
    tone:known.length?"bad":unknown?"warn":"ok"};
 },
 tests:[[{},"Затронуто — 1"],[{blind:true},"0 · неизвестно — 1"],[{report:"v1",extra:true},"Затронуто — 3"],[{bonus:"v2"},"0 · неизвестно — 0"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Ошибочные 2 486 ₽ попали в отчёт и в ведомость бонусов. После исправления на 6 500 ₽ обновили только отчёт. Почему нужно отдельно проверять ведомость?", "opts": [["Ведомость пересчитывает график продаж"], ["У ведомости своя публикация", 1], ["Исправление относится к другому дню"]], "why": "График уже читает исправление. Публикация ведомости от него независима."},
    q2: {"sec": "method", "q": "Один и тот же расчёт за день запускали дважды. Как сопоставить START и COMPLETE каждой попытки?", "opts": [["По идентификатору запуска", 1], ["По дате рассчитываемого отчёта"], ["По имени расчёта"]], "why": "Одинаковый runId обозначает конкретное выполнение. Число строк и день у разных работ могут совпасть."},
    q3: {"sec": "code", "q": "Если src обозначает вход, а dst результат расчёта, что можно найти по ключу src?", "opts": [["Источники, из которых получили src"], ["Все прошлые версии самого src"], ["Результаты, использовавшие src", 1]], "why": "Словарь forward направлен от входа к потребителям. Для поиска источника используется обратное направление.", "code": "forward[src].add(dst)", "lang": "python"},
    q4: {"sec": "method", "q": "В журнале происхождения данных есть связь между файлом и отчётом. Что она подтверждает?", "opts": [["Ошибка точно появилась в файле"], ["Файл участвовал в расчёте", 1], ["Каждая строка файла показана на экране"]], "why": "Связь указывает на использование. Причину и затронутые строки нужно проверить отдельно."},
    q5: {"sec": "method", "q": "Новую версию отчёта уже собрали. Что дополнительно покажет реестр публикаций?", "opts": [["Какая версия сейчас открыта читателю", 1], ["Сколько строк попало в итоговую таблицу"], ["Как долго шёл расчёт"]], "why": "Сборка и переключение могут происходить в разное время. В журнале расчёта нет гарантии выбора новой версии."}
  };
  window.PAGE = {
    id:"de-9-3", short:"DE-09", title:"Откуда взялась неверная сумма", where:"модуль «Дата инженерия», тема 09 «Качество данных и разбор инцидентов», страница 9.3",
    aiData:"Будем читать историю расчётов за два дня создания заказов. Время технического журнала на этой странице указано в UTC. В исходном файле `raw/2026-03-08/v1` сайт передал 446 ₽ вместо 4 460 ₽. С учётом оставшихся 2 040 ₽ в дневной витрине получилось 2 486 ₽. В отчёт и ведомость бонусов ушло одно и то же значение.",
    scene: {parts, mount, info:"Происхождение суммы",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"На схеме зависимостей в dbt видно, что и отчёт, и ведомость бонусов используют дневную витрину. За утро витрину успели обновить дважды. Стрелки на схеме остались прежними. Чтобы выяснить, какую версию прочитала программа начисления бонусов, придётся заглянуть в историю запусков."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from collections import defaultdict\nfrom lineage_events import events\n\nforward, backward = defaultdict(set), defaultdict(set)\ncompleted = []\nfor event in events():\n    if event[\"eventType\"] != \"COMPLETE\":\n        continue\n    completed.append(event[\"run\"][\"runId\"])\n    for source in event[\"inputs\"]:\n        for target in event[\"outputs\"]:\n            src, dst = source[\"name\"], target[\"name\"]\n            forward[src].add(dst)\n            backward[dst].add(src)\n\ndef walk(start, graph):\n    seen, todo = {start}, [start]\n    while todo:\n        for item in graph[todo.pop()]:\n            if item not in seen:\n                seen.add(item)\n                todo.append(item)\n    return seen - {start}\n\nfile = \"raw/2026-03-08/v1\"\nreport = \"dashboard/2026-03-08/v1\"\nbonus = \"bonus/2026-03-08/v1\"\ncurrent = {\"dashboard/2026-03-08/v2\", \"dashboard/2026-03-09/v1\", bonus}\nprevious = walk(report, backward)\naffected = walk(file, forward)\nprint(\"inputs\", sorted(previous))\nprint(\"all\", sorted(affected))\nprint(\"current\", sorted(affected & current))\nassert len(set(completed)) == 7\nassert previous == {file, \"daily/2026-03-08/v1\"}\nassert affected == {\"daily/2026-03-08/v1\", report, bonus}\nassert affected & current == {bonus}", "out": "inputs ['daily/2026-03-08/v1', 'raw/2026-03-08/v1']\nall ['bonus/2026-03-08/v1', 'daily/2026-03-08/v1', 'dashboard/2026-03-08/v1']\ncurrent ['bonus/2026-03-08/v1']"}}, glossary:{"word1": {"t": "Происхождение данных", "en": "Data lineage", "d": "Связи между результатами, работами и входами, по которым их получили."}, "word2": {"t": "Идентификатор запуска", "en": "Run ID", "d": "Обозначение отдельного выполнения работы."}, "word3": {"t": "Пространство имён", "en": "Namespace", "d": "Область, в которой имя объекта однозначно его определяет."}, "word4": {"t": "Словарь смежности", "en": "Adjacency map", "d": "Структура для поиска соседних узлов графа по одному узлу."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["lineage_events.py", "Локальный генератор 14 событий RunEvent по OpenLineage 2-0-2"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-9-3-openlineage-history.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Откуда взялась неверная сумма». Задание — Отдел лояльности получил новый выпуск bonus/2026-03-08/v2 из daily/2026-03-08/v2 и переключился на него. Изменилось ли число исторических потомков первого файла? Сколько действующих отчётов теперь используют старую версию? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кому придётся сообщить о проблеме». Сравни условия «8 марта · v1» и «8 марта · v2». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Откуда взялась неверная сумма» есть раздел «Чего граф не расскажет дежурному». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
