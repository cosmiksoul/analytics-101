(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Полная опись", "Магазин назвал два отделения и сайт. Именно эти имена ожидает итоговая задача.", "parts.json", "Прочитать опись", "north, south, web", "3 части"], ["Развёртывание", "Граф описывает одну функцию обработки. По списку появились три отдельных экземпляра.", "3 имени", "process.expand", "3 работы", "По 1 файлу"], ["Северное отделение", "Север прислал оплату вазы. Готовность одной части ещё не открывает общий отчёт.", "north", "1082", "2 040 ₽", "1 из 3"], ["Сайт", "Вторая успешная часть уже довела сумму до контроля. Третьего результата всё ещё нет.", "web", "Плюс 4 460 ₽", "6 500 ₽", "2 из 3"], ["Южное отделение", "В файле зафиксирован ноль по отменённой покупке. Это полноценная часть поставки.", "south", "1017 отменён", "0 ₽", "3 из 3"], ["Проверка имён", "Списки совпадают с учётом повторов. Можно сформировать новый файл.", "3 ответа", "Сравнить с описью", "3 разных имени", "Комплект"], ["Публикация", "Записывается сумма всего дня. После успешного завершения издатель сообщает об обновлении.", "6 500 ₽", "daily.json", "Asset обновлён", "1 сигнал"], ["Чтение", "Связанный граф получает основание запуститься. Чтение подтверждает сумму уже готового файла.", "shop_consumer", "Открыть daily.json", "8 марта", "6 500 ₽"]];
  const experiment = ["Пора ли запускать график", "Выберите поставку и предскажите решение по одной сумме. Затем проверьте состав имён и успешность обработки.", ["Часть", "Сумма, ₽", "Состояние"], [["Юг ещё не ответил", [["north", "2 040", "Готов"], ["web", "4 460", "Готов"], ["south", "—", "Ожидается"]], "Сигнала нет", "Сумма уже 6 500 ₽. Закрывать день нельзя, пока нет ответа третьего отделения."], ["Юг подтвердил ноль", [["north", "2 040", "Готов"], ["web", "4 460", "Готов"], ["south", "0", "Готов"]], "Публикуем 6 500 ₽", "Подтверждены три разных имени. Нулевая строка завершила комплект."], ["Повтор севера", [["north", "2 040", "Готов"], ["north", "2 040", "Готов"], ["web", "4 460", "Готов"]], "Сигнала нет", "Ответов три, но вместо юга повторно записан север. Ошибочная сумма составила бы 8 540 ₽."], ["Сайт не прочитан", [["north", "2 040", "Готов"], ["south", "0", "Готов"], ["web", "—", "Ошибка"]], "Сигнала нет", "Неуспешный экземпляр блокирует издателя. После восстановления нужно проверить весь комплект."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "8.4";
  const parts = [{"n": "01", "name": "Описание", "s": [0, 1]}, {"n": "02", "name": "Части", "s": [2, 3]}, {"n": "03", "name": "Сборка", "s": [4, 5]}, {"n": "04", "name": "Сигнал", "s": [6, 7]}];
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
 title:"Когда выдавать сигнал о готовности",
 hint:"На третьей минуте сумма совпала с контролем. Проверьте, чего ещё ждёт издатель и можно ли выдать день после повтора файла.",
 controls:[
  ["minute","Наблюдаем с начала",3,0,10,1,"мин"],
  ["web","Ответ сайта на минуте",3,1,10,1],
  ["south","Юг по описи","zero",[["zero","Подтвердил ноль"],["missing","Нет ответа"],["duplicate","Повтор севера"],["error","Ошибка типа"]]],
  ["closed","Юг закрыт по календарю и исключён из описи",false]
 ],
 render(v,u){
  const expected=[["Север",1,"Север",2040],["Сайт",v.web,"Сайт",4460]];
  if(!v.closed)expected.push(["Юг",5,v.south==="duplicate"?"Север":"Юг",v.south==="error"?null:v.south==="duplicate"?2040:0]);
  const files=expected.map(([name,time,actual,amount])=>{
   const arrived=v.minute>=time&&(name!=="Юг"||v.south!=="missing");
   return {name,actual,amount,time,arrived,valid:arrived&&actual===name&&amount!==null};
  });
  const ok=files.filter(x=>x.valid).length,bad=files.some(x=>x.arrived&&!x.valid);
  const partial=files.reduce((s,x)=>s+(x.arrived&&x.amount!==null?x.amount:0),0);
  const ready=ok===files.length;
  const result=(ready?"Сигнал выдан":"Сигнала нет")+" · принято "+ok+" из "+files.length+" · "+u.num(partial)+" ₽";
  return {result,tone:ready?"ok":bad?"bad":"warn",
   why:(ready?"Комплект готов с минуты "+Math.max(...files.map(x=>x.time))+".":bad?"Южная часть не прошла проверку. Требуется исправление.":"Ждём ответ по описи.")+" Сумма выше складывает все полученные числа, включая повтор. "+(v.closed?"У закрытого отделения ответ не запрашиваем.":"Нулевой ответ тоже нужен."),
   view:u.table(["Нужен","Пришло","Сумма, ₽"],files.map(x=>[x.name,x.arrived?x.actual:"Ждём",!x.arrived?"—":x.amount===null?"Ошибка":u.num(x.amount)]),files.flatMap((x,i)=>x.valid?[i]:[]))+
    u.flow([["Опись",files.length+" части","blue"],["Сверка",ok+" из "+files.length,bad?"red":"gold"],["Публикация",ready?"Да":"Нет",ready?"teal":"muted"]])};
 },
 tests:[[{},"Сигнала нет · принято 2 из 3 · 6500"],[{minute:5},"выдан · принято 3 из 3"],[{minute:5,south:"duplicate"},"Сигнала нет · принято 2 из 3 · 8540"],[{minute:5,web:8},"Сигнала нет · принято 2 из 3 · 2040"],[{closed:true},"выдан · принято 2 из 2"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене сумма уже 6 500 ₽, а итог закрыт?", "opts": [["Нет файла южного отделения", 1], ["Платёж сайта считается дважды"], ["У магазина четыре части"]], "why": "Опись содержит три имени. Третье отделение должно подтвердить даже нулевую сумму."},
    q2: {"sec": "code", "q": "Что изменяет вызов expand?", "opts": [["Публикует итог при каждом файле"], ["Создаёт работу на каждый элемент списка", 1], ["Выполняет одну задачу на всё содержимое"]], "why": "Элементы списка становятся отдельными аргументами экземпляров. Публикация описана в другой задаче.", "code": "process.expand(part=parts)", "lang": "python"},
    q3: {"sec": "method", "q": "Как проверить ответ north, north, web?", "opts": [["Сравнить длину со значением 3"], ["Убедиться, что все суммы целые"], ["Сравнить отсортированные списки с описью", 1]], "why": "Длина и типы совпадают с ожиданием, а состав имён различается."},
    q4: {"sec": "method", "q": "Куда поместить outlet полного дня?", "opts": [["В задачу успешной публикации", 1], ["В каждую обработку части"], ["В чтение манифеста"]], "why": "Только издатель проверяет весь набор и сохраняет результат. Более ранние сигналы преждевременны."},
    q5: {"sec": "method", "q": "Что доказывает тест отсутствия обращений при импорте?", "opts": [["Все файлы уже существуют"], ["Описание графа удалось прочитать без запроса подключения", 1], ["Событие дошло до читателя"]], "why": "Тест контролирует границу чтения подключения. Наличие поставки и доставка событий проверяются другими действиями."}
  };
  window.PAGE = {
    id:"de-8-4", short:"DE-08", title:"От файлов к готовой витрине", where:"модуль «Дата инженерия», тема 08 «Оркестрация в Airflow», страница 8.4",
    aiData:"Для занятия разложим учебные заказы по трём условным источникам. Северное отделение сообщает 2 040 ₽ за заказ 1082. Южное передаёт ноль, поскольку заказ 1017 отменён. Сайт сообщает 4 460 ₽ за 1068. Это разбиение придумано для упражнения. Все источники передают срез на начало 12 марта по заказам 8 марта.",
    scene: {parts, mount, info:"Готовность набора файлов", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В понедельник могут работать две кассы, а во вторник одна из них закрыта. Поставщик перечисляет ожидаемые части в манифесте. Для каждой части требуется однотипная работа. Менять код графа вручную перед каждым закрытием смены неудобно."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "parts = discover()\npublish(parts, process.expand(part=parts))"}, "sample2": {"title": "Фрагмент на Python", "lang": "python", "code": "READY = Asset(\"shop_daily_ready\")\n@task(outlets=[READY])\ndef publish(expected, results):\n    ..."}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "expected = [\"north\", \"south\", \"web\"]\n\ndef publish(results):\n    names = [name for name, _ in results]\n    total = sum(amount for _, amount in results)\n    complete = (bool(expected) and len(set(expected)) == len(expected)\n                and sorted(names) == sorted(expected))\n    print(names, total, \"ready\" if complete else \"blocked\")\n    return total if complete else None\n\npartial = [(\"north\", 2040), (\"web\", 4460)]\nassert publish(partial) is None\nassert publish(partial + [(\"south\", 0)]) == 6500\nassert publish(partial + [(\"north\", 2040)]) is None\nassert publish([(\"north\", 2040), (\"south\", 0)]) is None", "out": "['north', 'web'] 6500 blocked\n['north', 'web', 'south'] 6500 ready\n['north', 'web', 'north'] 8540 blocked\n['north', 'south'] 2040 blocked"}}, glossary:{"word1": {"t": "Динамическое развёртывание задач", "en": "Dynamic task mapping", "d": "Создание экземпляров задачи по данным, которые становятся известны при выполнении графа."}, "word2": {"t": "Экземпляр", "en": "Task instance", "d": "Конкретное исполнение задачи для запуска и при необходимости отдельного элемента списка."}, "word3": {"t": "Оператор", "en": "Operator", "d": "Описание работы, которую должен выполнить Airflow."}, "word4": {"t": "Хук", "en": "Hook", "d": "Компонент для подключения к определённой системе и работы с ней."}, "word5": {"t": "Опись", "en": "Manifest", "d": "Список частей, которые поставщик объявил обязательными для текущей поставки."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["parts_dag.py", "Граф обработки файлов и потребитель события Airflow 3.1.5"], ["check_parts.py", "Проверка отсутствия чтения при импорте и публикации во временной папке"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-8-4-airflow-files.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «От файлов к готовой витрине». Задание — Опись на понедельник содержит только north и web. Южное отделение закрыто по календарю. Получены оба файла на 300 и 400 ₽. Сколько экземпляров нужно, какой итог можно показать и что изменится, если опись неожиданно окажется пустой? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Пора ли запускать график». Сравни условия «Юг ещё не ответил» и «Сайт не прочитан». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «От файлов к готовой витрине» есть раздел «Почему события о готовности недостаточно». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
