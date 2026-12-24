(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Согласованная копия", "Восстановим состояние на восемь утра. Оно отражает обе учебные оплаты.", "08:00", "Копия", "2 строки", "6 500 ₽"], ["Последние события", "В отдельном источнике подтверждена непрерывная цепочка до 08:17.", "08:00", "+ 17 минут данных", "08:17", "Есть повтор"], ["Остановка выдачи", "С этой минуты аналитик не может открыть отчёт. Начинаем отсчёт перерыва.", "08:20", "Авария", "Дедлайн 08:50", "30 минут"], ["Решение", "Дежурный проверил доступность копии и выбрал пустую базу для восстановления.", "08:20", "+ 4 минуты", "08:24", "4 минуты"], ["Архив", "База открывается, но в ней пока нет событий после восьми утра.", "08:24", "+ 12 минут", "08:36", "16 минут"], ["Догрузка", "Восстанавливаем события с контролем пересечений. За последние три минуты подтверждения нет.", "08:36", "+ 6 минут", "08:42", "22 минуты"], ["Проверка", "Сверяем ключи, даты, суммы и права. Читатель открывает дневной итог.", "08:42", "+ 6 минут", "08:48", "28 минут"], ["Два сравнения", "Допустимы пять минут неподтверждённых данных и тридцать минут перерыва. Оба значения меньше цели.", "3 из 5 минут", "28 из 30 минут", "Обе цели выполнены", "Запас 2 минуты"]];
  const experiment = ["Поможет ли более свежая копия", "Установленные пределы составляют пять минут потерь и тридцать минут перерыва. Проверьте обе границы для каждого плана.", ["Условие", "Значение"], [["Без повтора", [["Копия", "08:00"], ["Данные до", "08:00"], ["Догрузка", "0 мин"], ["Перерыв", "22 мин"]], "Потеря до 20 минут", "Доступ вернётся вовремя. Граница данных слишком старая."], ["Быстрый повтор", [["Копия", "08:00"], ["Данные до", "08:17"], ["Догрузка", "6 мин"], ["Перерыв", "28 мин"]], "Обе цели выполнены", "Не подтверждены три минуты. Время выдачи 08:48."], ["Долгий повтор", [["Копия", "08:00"], ["Данные до", "08:17"], ["Догрузка", "12 мин"], ["Перерыв", "34 мин"]], "Опоздание на 4 минуты", "Та же полнота достигнута позже обещанного срока."], ["Свежая копия", [["Копия", "08:15"], ["Данные до", "08:15"], ["Догрузка", "0 мин"], ["Перерыв", "22 мин"]], "Ровно на границе RPO", "Принимаем условие, что размер копии и время восстановления не изменились. Потеря пяти минут ещё допустима."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "13.4";
  const parts = [{"n": "01", "name": "Копия", "s": [0, 1]}, {"n": "02", "name": "Сбой", "s": [2, 3]}, {"n": "03", "name": "Повтор", "s": [4, 5]}, {"n": "04", "name": "Приёмка", "s": [6, 7]}];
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
 title:'Верните отчёт к 08:50',hint:'Сбой в 08:20. Восстановление копии занимает 12 минут, заключительная проверка — 6. Для каждой попытки задайте время реакции и параметры повторной загрузки.',
 controls:[['response','До начала работ',4,1,12,1,'мин'],['on','Догрузить события после 08:00',true],['until','Подтверждено минут после 08:00',17,1,20,1,'мин'],['replay','Длительность повтора',6,1,16,1,'мин']],
 render(v,u){
 const lag=20-(v.on?v.until:0),total=v.response+18+(v.on?v.replay:0),clock=n=>'0'+(8+Math.floor(n/60))+':'+String(n%60).padStart(2,'0'),ok=lag<=5,t=total<=30;
 return {view:u.stack([['Реакция',v.response,'blue'],['Копия',12,'gold'],...(v.on?[['Повтор',v.replay,'teal']]:[]),['Сверка',6,'muted']])+u.table(['Цель','Факт','Оценка'],[['RPO ≤ 5 мин',lag+' мин',ok?'Да':'Нет'],['RTO ≤ 30 мин',total+' мин',t?'Да':'Нет']], [!ok?0:-1,!t?1:-1])+u.stats([['Данные до',clock(20-lag),ok?'teal':'red'],['Отчёт открыт',clock(20+total),t?'teal':'red']]),
 result:'Разрыв '+lag+' мин · перерыв '+total+' мин · выполнено '+(+t + +ok)+' из 2',
 why:!v.on?'Без повтора восстанавливается только состояние на 08:00. Обе настройки повторной загрузки сейчас не влияют на результат.':!ok&&!t?'Нужно и продвинуть подтверждённую точку минимум до 08:15, и сократить перерыв на '+(total-30)+' мин.':!ok?'Не хватает '+(lag-5)+' мин непрерывной истории. Проверьте доступность событий.':!t?'Объём восстановлен. Сократите время работ на '+(total-30)+' мин.':'Можно открывать отчёт. Запас на непредвиденную задержку — '+(30-total)+' мин.',tone:t&&ok?'ok':'bad'}
 },tests:[[{},'Разрыв 3 мин · перерыв 28 мин · выполнено 2 из 2'],[{on:false},'Разрыв 20 мин · перерыв 22 мин'],[{until:15,replay:8},'выполнено 2 из 2'],[{until:14,replay:9},'выполнено 0 из 2'],[{response:12,replay:16},'перерыв 46 мин']]};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене перерыв составил 28 минут?", "opts": [["Это возраст копии"], ["Сложили решение, восстановление, повтор и проверку", 1], ["Такой срок у архива"]], "why": "Время недоступности отсчитывается от 08:20 до 08:48."},
    q2: {"sec": "code", "q": "Что даст эта строка для последней точки 08:17?", "opts": [["3 минуты", 1], ["17 минут"], ["37 минут"]], "why": "Используем минуты после 08:00. Разность 20 и 17 равна 3.", "code": "gap = failure - covered", "lang": "python"},
    q3: {"sec": "method", "q": "Какая проверка найдёт подмену номера с той же суммой?", "opts": [["Только сумма"], ["Размер файла"], ["Сравнение ключей с исходными", 1]], "why": "Сумма и число строк могут совпасть при разных номерах."},
    q4: {"sec": "method", "q": "Почему в опыте роль уже есть при восстановлении?", "opts": [["Обе базы на одном экземпляре", 1], ["Её всегда создаёт pg_dump"], ["Роль хранится в первой оплате"]], "why": "Роли общие для экземпляра. На другом сервере их потребуется подготовить."},
    q5: {"sec": "method", "q": "Когда закончить замер по договору?", "opts": [["Когда появился файл"], ["Когда читатель открыл проверенный отчёт", 1], ["При начале загрузки"]], "why": "Потребитель ещё не может работать в момент запуска восстановления."}
  };
  window.PAGE = {
    id:"de-13-4", short:"DE-13", title:"Можно ли восстановиться из копии", where:"модуль «Дата инженерия», тема 13 «Доступ, хранение и восстановление», страница 13.4",
    aiData:"В учебной истории на обнаружение и решение ушли четыре минуты. Ещё двенадцать заняли создание новой базы и загрузка копии. Для сверки и открытия доступа оставим шесть минут. Без повторной обработки получится 22 минуты. По времени укладываемся, но запасной источник изменений пока не использовали.",
    scene: {parts, mount, info:"Учебное восстановление", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Сначала спросите, до какого момента удастся вернуть данные. Допустим, последняя согласованная копия отражает состояние на 08:00. Если других источников нет, между этим состоянием и аварией остаётся двадцать минут. Вы ещё не знаете, сколько там было заказов. Вы знаете длину промежутка, за который не можете обещать сохранность."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Команды терминала", "lang": "text", "code": "pg_dump -Fc -d lab_source -f exercise.dump\ncreatedb -T template0 lab_restored\npg_restore --exit-on-error -d lab_restored exercise.dump"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "failure = 20\nfor covered, replay in [(0, 0), (17, 6), (17, 12)]:\n    gap = failure - covered\n    outage = 4 + 12 + replay + 6\n    print(\"Разрыв\", gap, \"перерыв\", outage,\n          \"RPO\", gap <= 5, \"RTO\", outage <= 30)\n    assert (gap, outage) in [(20, 22), (3, 28), (3, 34)]", "out": "Разрыв 20 перерыв 22 RPO False RTO True\nРазрыв 3 перерыв 28 RPO True RTO True\nРазрыв 3 перерыв 34 RPO True RTO False"}}, glossary:{"word1": {"t": "Целевая точка восстановления", "en": "recovery point objective", "d": "Допустимый интервал потери последних изменений, сокращённо RPO."}, "word2": {"t": "Целевое время восстановления", "en": "recovery time objective", "d": "Максимально допустимая длительность недоступности услуги, сокращённо RTO."}, "word3": {"t": "Архив", "en": "archive", "d": "В нашем опыте это файл логической копии PostgreSQL в формате для pg_restore."}, "word4": {"t": "WAL", "en": "write-ahead log", "d": "Журнал PostgreSQL с записями изменений, необходимыми для восстановления."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["restore_lab.py", "Опыт с PostgreSQL 16 на одноразовом экземпляре"], ["result.json", "Фактические замеры локального восстановления"], ["report.md", "Форма акта повторной проверки"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-13-4-restore-drill.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Можно ли восстановиться из копии». Задание — Дежурный нашёл полный ряд событий только до 08:14. Догрузка заняла восемь минут, остальные этапы прежние. Какие обещания выполнены? Назовите ближайшую точку данных, с которой обе проверки пройдут. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Поможет ли более свежая копия». Сравни условия «Без повтора» и «Свежая копия». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Можно ли восстановиться из копии» есть раздел «Откуда взять недостающий интервал». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
