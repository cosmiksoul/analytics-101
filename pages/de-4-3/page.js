(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Первые три месяца", "В исходной таблице 180 дней. Отчёт просит даты до апреля, поэтому половина заказов не подходит.", "180 000 заказов", "Январь — март", "90 000 совпадений", "1 147 чтений"], ["Граница квартала", "Назначим каждому кварталу свой раздел. Заказ от 1 апреля попадёт во второй.", "Дата 1 апреля", "Проверить диапазоны", "quarter2", "1 раздел"], ["Исключаем второй", "В отчёте нет дат второго квартала. Планировщик оставил только чтение первого.", "periods", "Отсечь quarter2", "90 000 заказов", "574 чтения"], ["Дневные суммы", "Сложим заказы каждого дня. Число строк сократилось в тысячу раз.", "180 000 заказов", "Группа по day", "180 дневных строк", "1 страница"], ["Утренний отчёт", "Из дневного набора выбираем январь, февраль и март. Складываем девяносто сумм.", "180 дней", "Выбрать 90", "280 800 000 ₽", "1 обращение"], ["Пришла отмена", "Заказ 1066000 создан в марте. Пока таблица daily не обновлена, отчёт завышает результат.", "8 марта", "Отменить 4 460 ₽", "999 оплаченных", "1 старый итог"], ["Пересчёт за день", "У таблицы нет индекса по дате. Поиск одной тысячи заказов прошёл весь первый раздел.", "quarter1", "Пересобрать 8 марта", "1 замена в daily", "574 блока данных"], ["Контроль квартала", "Сравним дневную сумму и свежий расчёт по заказам. Снижение точно соответствует одному чеку.", "280 800 000 ₽", "Вычесть 4 460 ₽", "280 795 540 ₽", "Расхождение 0 ₽"]];
  const experiment = ["Сколько дней придётся пересобрать", "Выберите период чтения и набор исправлений. Считайте строки подходящих дней при прямом доступе, как в модели Python. В PostgreSQL фактический просмотр может быть шире.", ["Период", "Дневных строк в отчёте", "Заказов пересобрать"], [["Квартал без правок", [["Январь и февраль", "59", "0"], ["Март", "31", "0"]], "Один раздел", "До пересчёта новых исправлений не поступало. Отчёт читает готовые девяносто строк."], ["Две правки за 8 марта", [["Январь и февраль", "59", "0"], ["Март", "31", "1 000"]], "Одна дата", "Обе отмены меняют одну сумму. После приёма всей порции достаточно одной пересборки."], ["Четыре правки", [["Январь и февраль", "59", "0"], ["Март", "31", "3 000"]], "Три даты", "Две правки относятся к 8 марта, ещё по одной — к 9 и 11 марта. В Python прочитаем три тысячи заказов."], ["Стык кварталов", [["31 марта", "1", "1 000"], ["1 апреля", "1", "1 000"]], "Два раздела", "В каждом из двух дней изменился один заказ. Пересобираем два дня и обращаемся к обоим разделам."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "4.3";
  const parts = [{"n": "01", "name": "Квартал", "s": [0, 1]}, {"n": "02", "name": "Разделы", "s": [2, 3]}, {"n": "03", "name": "Дни", "s": [4, 5]}, {"n": "04", "name": "Исправление", "s": [6, 7]}];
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
 title:"Сколько чтений накопится за сутки",
 hint:"Сравните четыре исправленные даты по отдельности и одним запросом. Затем подберите границу марта, на которой запрос затронет второй квартал.",
 controls:[
  ["march","День начала периода в марте",1,1,31,1],
  ["opens","Просмотров за сутки",3,1,12,1],
  ["fix","Исправленных дат в I квартале",4,0,10,1],
  ["batch","Пересчитывать эти дни одним запросом",false]
 ],
 render(v,u){
  const april=Math.max(0,v.march+29-31), part=1+Number(april>0);
  const direct=v.opens*574*part, whole=v.opens*1147;
  const cost=(v.batch?Number(v.fix>0):v.fix)*574;
  const daily=cost+v.opens, delta=direct-daily;
  return {
   result:"Чтение разделов "+u.num(direct)+", сводка с обновлением "+u.num(daily),
   why:"В марте выбрано дней "+(30-april)+", в апреле "+april+". Обращений при пересчёте дней "+u.num(cost)+". "+(delta>0?"Сводка экономит "+u.num(delta)+" по сравнению с пересчётом по разделам.":delta<0?"Чтение разделов экономит "+u.num(-delta)+" по сравнению со сводкой.":"Число обращений совпало.")+" Запись новых итогов не учтена.",
   tone:delta>0?"ok":"warn",
   view:u.stack([["Март",30-april,"teal"],["Апрель",april,"gold"]].filter(a=>a[1]>0))+
    u.bars([["Общая таблица",whole,"muted"],["По разделам",direct,"blue"],["Сводка за сутки",daily,delta>=0?"teal":"gold"]])+
    u.stats([["Разделов в запросе",part],["Пересчёты, обращений",u.num(cost)],["Чтение сводки",v.opens]])
  };
 },
 tests:[[{},"разделов 1722, сводка с обновлением 2299"],[{batch:true},"обновлением 577"],[{march:2},"разделов 1722"],[{march:3},"разделов 3444"],[{fix:0,batch:true},"обновлением 3"],[{opens:1,fix:1},"разделов 574, сводка с обновлением 575"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене 8 марта потребовало чтения целого квартала?", "opts": [["На день было 90 000 заказов"], ["У раздела не было индекса по дате", 1], ["Все оплаты отменены"]], "why": "Отсекается второй квартал. В первом без индекса пришлось проверить все даты ради 999 оплаченных строк."},
    q2: {"sec": "code", "q": "Какой заказ попадёт во второй раздел?", "opts": [["31 марта"], ["1 января"], ["1 апреля", 1]], "why": "Верхняя граница первого раздела исключена. Две остальные даты раньше неё.", "code": "FOR VALUES FROM ('2026-04-01') TO ('2026-07-01')", "lang": "sql"},
    q3: {"sec": "method", "q": "На сколько изменится итог при повторе той же отмены в примере?", "opts": [["На ноль", 1], ["Уменьшится ещё на 4 460 ₽"], ["Увеличится на 4 460 ₽"]], "why": "Повторная сборка исходит из того же состояния и заменяет сумму. Арифметического повторного вычитания нет."},
    q4: {"sec": "method", "q": "Что делает COALESCE при отсутствии оплаченных строк?", "opts": [["Удаляет дату"], ["Заменяет пустую сумму нулём", 1], ["Возвращает прежний итог"]], "why": "Без группировки SUM даст NULL. COALESCE подставляет ноль для обновления даты."},
    q5: {"sec": "method", "q": "Как посчитать вклад конкретного клиента по таблице daily?", "opts": [["Сложить все суммы"], ["Отфильтровать одну дату"], ["Потребуется другой источник с номером клиента", 1]], "why": "В daily сохранена общая сумма по дню. При сложении или фильтрации долю покупателя восстановить нельзя."}
  };
  window.PAGE = {
    id:"de-4-3", short:"DE-04", title:"Разбиение по датам и предрасчёт", where:"модуль «Дата инженерия», тема 04 «Как база выполняет запрос», страница 4.3",
    aiData:"В предыдущем уроке мы добавляли покупателю крупную партию заказов. Для этого опыта вернёмся к исходным 180 000 без дополнительной поставки. Первые 90 дней 2026 года составляют январь, февраль и март. Следующие 90 дней заканчиваются 29 июня. Ежедневно поступает по тысяче заказов. На старте оплачены все.",
    scene: {parts, mount, info:"Разделы и сводка", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Менеджеру нужна одна сумма за квартал. Для неё можно заново сложить все оплаченные заказы. Можно также складывать их при загрузке каждого дня, сохранить девяносто чисел и обращаться к ним при открытии отчёта. Различие станет заметным уже при первом исправлении прошлого дня."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "# День 0 — 1 января, день 66 — 8 марта. В сутках 1000 заказов.\nprices = (2040, 2860, 4460)\norders = [prices[(n+17) % 3] for n in range(180_000)]\ncancelled = set()\n\ndef sales(day):\n    start = day * 1000\n    return sum(orders[n] for n in range(start, start+1000)\n               if n not in cancelled)\n\ndaily = {day: sales(day) for day in range(180)}\nprint(\"До отмены:\", sum(daily[d] for d in range(90)))\nassert sum(daily[d] for d in range(90)) == 280_800_000\n\ndef repair(numbers):\n    # Номера в генераторе начинаются с 1 000 000.\n    offsets = {key-1_000_000 for key in numbers}\n    cancelled.update(offsets)\n    days = {n//1000 for n in offsets}\n    for day in days:\n        daily[day] = sales(day)\n    print(\"Дни:\", sorted(days), \"Проверено заказов:\", 1000*len(days))\n    assert all(daily[d] == sales(d) for d in days)\n\nrepair([1_066_000])\nnew = sum(daily[d] for d in range(90))\nprint(\"После отмены:\", new)\nassert new == sum(sales(d) for d in range(90)) == 280_795_540\nrepair([1_066_000, 1_066_001, 1_067_000, 1_069_000])\nassert sum(daily[d] for d in range(90)) == sum(sales(d) for d in range(90))", "out": "До отмены: 280800000\nДни: [66] Проверено заказов: 1000\nПосле отмены: 280795540\nДни: [66, 67, 69] Проверено заказов: 3000"}}, glossary:{"word1": {"t": "Разбиение по диапазонам", "en": "Range partitioning", "d": "Распределение строк по разделам на основании интервала значений поля."}, "word2": {"t": "Раздел", "en": "Partition", "d": "Часть таблицы с собственным правилом отбора строк."}, "word3": {"t": "Отсечение разделов", "en": "Partition pruning", "d": "Исключение из плана тех частей таблицы, где не может быть совпадений."}, "word4": {"t": "Предрасчёт", "en": "Precomputation", "d": "Вычисление и сохранение итогов до обращения пользователя."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["plan.sql", "Два раздела и пересборка одного дня в PostgreSQL"], ["plan.txt", "Измеренные планы трёх вариантов чтения и одного исправления"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-4-3-quarterly-sales.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Разбиение по датам и предрасчёт». Задание — Покупатель отменил заказ 1066000 ещё раз. Сразу после первой пересборки вызовите `repair([1_066_000])` повторно. Затем выберите в отчёте период с 31 марта по 1 апреля включительно. Какие разделы понадобятся и сколько строк вернёт фильтр по дневной сводке? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько дней придётся пересобрать». Сравни условия «Квартал без правок» и «Стык кварталов». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Разбиение по датам и предрасчёт» есть раздел «Что сводка уже не расскажет». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
