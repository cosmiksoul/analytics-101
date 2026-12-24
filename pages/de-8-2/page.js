(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Дата из параметра", "Оператор запускает проверку воскресенья. Очередная попытка получит тот же день.", "day", "Разобрать дату", "2026-03-08", "1 запуск"], ["Адрес из подключения", "Исполнитель находит общий каталог в настройках. В журнал достаточно записать день и имя задачи.", "shop_files", "Поле root", "Папка 8 марта", "Без пароля"], ["Первая попытка", "Сеть не ответила вовремя. О числе заказов пока ничего не известно.", "06:00", "Тайм-аут", "Пауза 3 минуты", "Попытка 1"], ["Вторая попытка", "Чтение прошло. Манифест подтверждает завершение поставки за нужную дату.", "06:03", "manifest.json", "Ожидаем 3 строки", "Попытка 2"], ["Проверка", "Список содержит три разных целых номера. Сравнение с описанием прошло.", "orders.json", "1082, 1017, 1068", "3 из 3", "Полный файл"], ["Передача ссылки", "Первая задача возвращает путь и число строк. Передавать файл через служебную базу не требуется.", "Путь и число 3", "XCom", "Задача choose", "2 поля"], ["Обычная ветвь", "Число положительное, поэтому выбираем загрузку. Задача нулевого дня пропущена.", "rows = 3", "choose", "load", "3 заказа"], ["Другой день", "В корректном пустом файле нет номеров. Манифест тоже обещал ноль, поэтому это штатный исход.", "0 из 0", "choose", "record_zero", "Без повтора"]];
  const experiment = ["Как закончится загрузка", "Подставьте исход первой попытки. Сравните число обращений, выбранную ветвь и причину остановки.", ["Момент", "Наблюдение", "Решение"], [["Тайм-аут, затем успех", [["06:00", "Тайм-аут", "Повтор"], ["06:03", "3 из 3", "load"]], "2 попытки", "После временного сбоя пришла подтверждённая поставка. Ещё один повтор не нужен."], ["Не хватает строки", [["06:00", "Ожидается 3", "Проверить файл"], ["06:00", "Найдено 2", "Остановить"]], "1 попытка", "Готовая поставка нарушила договор. Нужна новая версия файла."], ["Подтверждённый ноль", [["06:00", "В описании 0", "Проверить файл"], ["06:00", "Список пуст", "record_zero"]], "Успех с нулём", "Обе стороны совпали. Тайм-аут дал бы другой результат."], ["Три тайм-аута", [["06:00", "Тайм-аут", "Повтор"], ["06:03", "Тайм-аут", "Повтор"], ["06:06", "Тайм-аут", "Остановить"]], "3 попытки", "Использованы первоначальная попытка и две дополнительные. Число заказов осталось неизвестным."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "8.2";
  const parts = [{"n": "01", "name": "Параметры", "s": [0, 1]}, {"n": "02", "name": "Попытки", "s": [2, 3]}, {"n": "03", "name": "Передача", "s": [4, 5]}, {"n": "04", "name": "Решение", "s": [6, 7]}];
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
 title:"Успеет ли следующая попытка к 06:10",
 hint:"Проверьте два тайм-аута при трёхминутной паузе. Подберите наибольшую паузу, при которой успеете получить файл к встрече.",
 controls:[
  ["timeouts","Тайм-аутов подряд",2,0,4,1],
  ["retries","Разрешено повторов",2,0,4,1],
  ["pause","Пауза после тайм-аута",3,1,6,1,"мин"],
  ["payload","Когда файл откроется","valid",[["valid","3 из 3"],["short","2 из 3"],["empty","0 из 0"],["duplicate","Повтор номера"]]]
 ],
 render(v,u){
  const ts=n=>"06:"+String(n).padStart(2,"0");
  const rows=[],ids={valid:[1082,1017,1068],short:[1082,1017],empty:[],duplicate:[1082,1017,1017]}[v.payload];
  let minute=0,reason="",done=false;
  for(let i=0;i<=v.retries;i++){
   const from=minute++;
   if(i<v.timeouts){
    const again=i<v.retries;
    rows.push([ts(from),"До "+ts(minute)+" · тайм-аут"+(again?", затем перерыв "+v.pause+" мин":", повторы исчерпаны"),"red"]);
    if(again)minute+=v.pause;
    else reason="Нет ответа";
   }else{
    const expected=v.payload==="empty"?0:3;
    reason=ids.length!==expected?"Неполный файл":new Set(ids).size!==ids.length?"Повтор номера":ids.length?"load":"record_zero";
    done=["load","record_zero"].includes(reason);
    rows.push([ts(from),"До "+ts(minute)+" · "+reason,done?"teal":"red"]); break;
   }
  }
  return {result:ts(minute)+" · "+reason+" · попыток "+rows.length,
   tone:done?(minute<=10?"ok":"warn"):"bad",
   why:done?(minute<=10?"До срока осталось "+(10-minute)+" мин.":"Опоздание на "+(minute-10)+" мин.")+(ids.length?" Можно принять три заказа.":" Пустой день подтверждён."):reason==="Нет ответа"?"Файл ещё не открывался. О числе заказов сведений нет.":"Содержимое уже известного файла не пройдёт проверку повторно. Ждём исправления.",
   view:u.line(rows)+u.stack([["Чтение, мин",rows.length,"blue"],["Паузы, мин",minute-rows.length,"gold"]].filter(r=>r[1]>0))};
 },
 tests:[[{},"06:09 · load · попыток 3"],[{pause:4},"06:11 · load"],[{retries:1},"06:05 · Нет ответа"],[{timeouts:0,payload:"empty"},"06:01 · record_zero"],[{retries:4,payload:"short"},"06:09 · Неполный файл · попыток 3"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене после 06:03 выбрана load?", "opts": [["Часы прошли отметку 06:00"], ["Проверены три строки из трёх", 1], ["Любая повторная попытка означает успех"]], "why": "Ветвление смотрит на результат проверки. Время и номер попытки сами по себе не подтверждают файл."},
    q2: {"sec": "code", "q": "Сколько всего попыток возможно при этой настройке?", "opts": [["Две"], ["Четыре"], ["Три", 1]], "why": "Считаем первый вызов и две дополнительные попытки при подходящей ошибке.", "code": "@task(retries=2, retry_delay=timedelta(minutes=3))", "lang": "python"},
    q3: {"sec": "method", "q": "Что передать через XCom?", "opts": [["Ссылку на общий файл и число строк", 1], ["Пароль от хранилища"], ["Всё содержимое большой таблицы"]], "why": "Доступ настраивается отдельно, крупные результаты остаются в хранилище. Дальше достаточно ссылки."},
    q4: {"sec": "method", "q": "Что означает пустой список при ожидаемых трёх строках?", "opts": [["Штатный ноль"], ["Нарушение полноты", 1], ["Покупатели всё отменили"]], "why": "Пустой файл не совпадает с описанием. Для подтверждённого нуля ожидание тоже должно быть нулевым."},
    q5: {"sec": "method", "q": "Почему путь может не открыться на второй машине?", "opts": [["Иное локальное хранилище", 1], ["У пути слишком мало полей"], ["В графе две ветви"]], "why": "XCom передал текст пути. Он не копировал сам файл на другую машину."}
  };
  window.PAGE = {
    id:"de-8-2", short:"DE-08", title:"Передача параметров и ошибки задач", where:"модуль «Дата инженерия», тема 08 «Оркестрация в Airflow», страница 8.2",
    aiData:"Поставщик кладёт в папку `2026-03-08` два файла. В `manifest.json` указаны дата, признак завершения и число строк. Такое описание поставки называют манифестом. В `orders.json` лежат номера заказов. Для воскресенья это `[1082, 1017, 1068]`. Считаем, что поставщик открывает манифест читателям последним и после этого опубликованные файлы не меняет.",
    scene: {parts, mount, info:"Ошибки и повторы задач", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"После временного сбоя сети тот же запрос через три минуты может пройти. После ошибки в уже опубликованном файле повторное чтение той же версии обычно даёт ту же ошибку. Повторять всё подряд дорого для источника и неудобно для дежурного, который поздно узнаёт о дефекте."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "return {\"path\": str(path), \"rows\": count}"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "def run(events):\n    log = []\n    for attempt, event in enumerate(events[:3]):\n        time = f\"06:{3 * attempt:02}\"\n        if event == \"timeout\":\n            log.append((time, \"retry\" if attempt < 2 else \"failed\"))\n            continue\n        expected, keys = event\n        if len(keys) != expected or len(set(keys)) != expected:\n            log.append((time, \"invalid\"))\n        else:\n            log.append((time, \"load\" if keys else \"record_zero\"))\n        break\n    print(log)\n    return log[-1][1]\n\nassert run([\"timeout\", (3,[1082,1017,1068])]) == \"load\"\nassert run([(3,[1082,1017])]) == \"invalid\"\nassert run([(0,[])]) == \"record_zero\"\nassert run([\"timeout\"] * 3) == \"failed\"\nassert run([\"timeout\", (2,[1082,1082])]) == \"invalid\"", "out": "[('06:00', 'retry'), ('06:03', 'load')]\n[('06:00', 'invalid')]\n[('06:00', 'record_zero')]\n[('06:00', 'retry'), ('06:03', 'retry'), ('06:06', 'failed')]\n[('06:00', 'retry'), ('06:03', 'invalid')]"}}, glossary:{"word1": {"t": "Попытка", "en": "Try", "d": "Одно выполнение задачи внутри заданного запуска."}, "word2": {"t": "Манифест", "en": "Manifest", "d": "Согласованное описание ожидаемой поставки и признаков её готовности."}, "word3": {"t": "Параметр запуска", "en": "Run parameter", "d": "Значение, заданное для конкретного выполнения графа."}, "word4": {"t": "Ветвление", "en": "Branching", "d": "Выбор исполняемых задач на основании результата предыдущего шага."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["delivery_dag.py", "Подключение, передача ссылки и ветвление в Airflow 3.1.5"], ["check_delivery.py", "Проверка графа и чтения учебных файлов во временной папке"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-8-2-airflow-retries.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Передача параметров и ошибки задач». Задание — Первая попытка завершилась тайм-аутом. Во второй манифест обещает два заказа, а файл содержит номера 1082 и 1082. Сколько раз обратиться к источнику и какой результат записать дежурному? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как закончится загрузка». Сравни условия «Тайм-аут, затем успех» и «Три тайм-аута». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Передача параметров и ошибки задач» есть раздел «Какие гарантии даёт учебная проверка». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
