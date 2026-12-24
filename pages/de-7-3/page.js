(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Исходная таблица", "До 11 марта оплачены все пять покупок. Сумма по трём дням совпала с кассой.", "8, 9 и 10 марта", "9 360 + 700 + 900", "3 дня", "10 960 ₽"], ["Две отмены", "Поставка за среду приносит два номера. У обоих заказы оформлены раньше.", "11 марта", "1017 и 2010", "2 отмены", "3 560 ₽"], ["Поиск дней", "Смотрим дату создания каждого изменившегося заказа. В списке нет среды.", "1017 и 2010", "Найти created_day", "8 и 9 марта", "2 ключа"], ["Возврат истории", "Для воскресенья из истории вернулись ещё две покупки. Их статусы не менялись.", "8 марта", "1082, 1017, 1068", "2 оплаты", "6 500 ₽"], ["Нулевая строка", "У понедельника после отмены не осталось оплат. Единственный заказ сохраняет группу.", "9 марта", "2010 отменён", "1 заказ", "0 ₽"], ["Замена", "Обновляем два ключа. За вторник сохраняем готовые 900 ₽.", "3 прежних дня", "Заменить 2 строки", "6 500 + 0 + 900", "7 400 ₽"], ["Прямая сверка", "Сравниваем частичный результат с полным. Лишних строк нет.", "Обновление", "EXCEPT ALL", "Полная сборка", "0 лишних"], ["Обратная сверка", "Меняем стороны. Теперь проверяем пропуски, в том числе строку с нулём.", "Полная сборка", "EXCEPT ALL", "Обновление", "0 пропусков"]];
  const experiment = ["Какие дни попадут в пересчёт", "Выберите правило отбора после окончания 11 марта. Сравните сохранённые суммы с полной сборкой на той же границе.", ["День", "Обновление, ₽", "Полностью, ₽"], [["Только новые даты", [["8 марта", "9 360", "6 500"], ["9 марта", "700", "0"], ["10 марта", "900", "900"]], "Лишние 3 560 ₽", "После 10 марта новых дней создания нет. Номера с отменами остались в старых итогах."], ["Окно 10–11 марта", [["8 марта", "9 360", "6 500"], ["9 марта", "700", "0"], ["10 марта", "900", "900"]], "Лишние 3 560 ₽", "Повторно посчитали вторник. Обе затронутые даты лежат до окна."], ["Только оплаты затронутых дней", [["8 марта", "6 500", "6 500"], ["9 марта", "700", "0"], ["10 марта", "900", "900"]], "Лишние 700 ₽", "Если до группировки убрать все отмены, в обновлении не окажется строки за 9 марта."], ["Все затронутые дни", [["8 марта", "6 500", "6 500"], ["9 марта", "0", "0"], ["10 марта", "900", "900"]], "Разница 0 ₽", "Нулевой вклад отменённого заказа сохраняет дату. Вторая обработка той же порции приводит к тем же значениям."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "7.3";
  const parts = [{"n": "01", "name": "Срезы", "s": [0, 1]}, {"n": "02", "name": "Поиск", "s": [2, 3]}, {"n": "03", "name": "Замена", "s": [4, 5]}, {"n": "04", "name": "Сверка", "s": [6, 7]}];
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
 title:"Какие даты пересчитать после отмены",
 hint:"Найдите самое узкое окно без ошибки. Затем сравните число повторно обработанных заказов с отбором по ключам.",
 controls:[
  ["mode","Правило отбора","window",[["window","Окно"],["new","Новые даты"],["keys","По ключам"],["all","Все даты"]]],
  ["span","Длина окна",2,1,4,1,"дн."],
  ["count","Заказов 10 марта по 900 ₽",1,1,100,1],
  ["drop","Отбросить отмены до группировки",false]
 ],
 render(v,u){
  const source=[[8,3,9360,6500],[9,1,700,0],[10,v.count,900*v.count,900*v.count]];
  const chosen=[8,9,10,11].filter(d=>v.mode==="window"?d>11-v.span:v.mode==="new"?d>10:v.mode==="keys"?[8,9].includes(d):d<=10);
  let n=0,amount=0,control=0;
  const mismatch=[];
  const rows=source.map(([day,count,old,fresh],i)=>{
   const take=chosen.includes(day);
   if(take)n+=count;
   const actual=take&&!(v.drop&&fresh===0)?fresh:old;
   amount+=actual;control+=fresh;
   if(actual!==fresh)mismatch.push(i);
   return [day+" марта",u.num(actual),u.num(fresh)];
  });
  return {result:"Итог "+u.num(amount)+" ₽ · разница "+u.num(amount-control)+" ₽ · заказов в расчёте "+n,
   tone:mismatch.length?"bad":"ok",why:(chosen.includes(9)&&v.drop?"У 9 марта нет оплат. Его ключ исчез из обновления, в таблице остались 700 ₽. ":mismatch.length?"Изменившиеся даты остались за пределами отбора. ":"Все три даты совпали с эталоном. ")+(v.mode==="window"?"Окно заканчивается 11 марта.":"Длина окна применяется только к режиму «Окно».")+" На полосе отмечены выбранные даты, включая возможные пустые.",
   view:u.strip([8,9,10,11].map(d=>[d+" мар.",chosen.includes(d)?"teal":"muted",chosen.includes(d)?"Выбрана":"Пропущена"]))+
    u.table(["Создан","Итог, ₽","Эталон, ₽"],rows,mismatch)+
    u.bars([["Заново",n,"gold"],["Полностью",4+v.count,"blue"]])};
 },
 tests:[[{},"10960 ₽ · разница 3560"],[{span:3},"10260 ₽ · разница 2860"],[{span:4},"7400 ₽ · разница 0"],[{mode:"keys",count:100},"96500 ₽ · разница 0 ₽ · заказов в расчёте 4"],[{mode:"keys",drop:true},"разница 700"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене пересчитали 8 марта?", "opts": [["Событие пришло в воскресенье"], ["Тогда оформили заказ 1017", 1], ["Это самая старая дата таблицы"]], "why": "Витрина хранит день оформления. Номер 1017 изменился 11 марта, а возраст даты не был условием."},
    q2: {"sec": "method", "q": "Какая строка могла остаться старой при фильтрации только оплат?", "opts": [["8 марта"], ["10 марта"], ["9 марта", 1]], "why": "Девятого не осталось ни одной оплаты. Без строки группы стратегия замены не узнает о новом нуле."},
    q3: {"sec": "code", "q": "Что решает эта настройка?", "opts": [["Сопоставление прежних и новых дней", 1], ["Поиск всех изменившихся номеров"], ["Проверку уникальности"]], "why": "Ключ задаёт сопоставление. Набор дней готовит запрос, а нарушения уникальности ищет отдельный тест.", "code": "unique_key='created_day'", "lang": "python"},
    q4: {"sec": "method", "q": "Для чего нужно обратное сравнение?", "opts": [["Чтобы проверить скорость"], ["Чтобы найти строки эталона, которых не хватает", 1], ["Чтобы пересчитать время отмены"]], "why": "При одностороннем поиске лишних строк пропуск может остаться незамеченным."},
    q5: {"sec": "method", "q": "Что выбрать при переносе заказа между датами?", "opts": [["Только новую дату"], ["Только старую дату"], ["Обе даты", 1]], "why": "Старая группа лишится оплаты, новая её получит. Проверять нужно обе."}
  };
  window.PAGE = {
    id:"de-7-3", short:"DE-07", title:"Пересчёт изменившихся дней", where:"модуль «Дата инженерия», тема 07 «Витрины на SQL и dbt», страница 7.3",
    aiData:"К трём заказам 8 марта добавим учебные заказы 2010 на 700 ₽ за 9 марта и 2011 на 900 ₽ за 10 марта. В примере для дополнительных заказов известны только платежи и отмены. День оформления записан в каждом событии, поэтому для его поиска не нужно отдельное событие создания.",
    scene: {parts, mount, info:"Пересчёт изменившихся дней", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Загрузка нашла событие с датой 11 марта. В нём указан номер 1017. Если сгруппировать события по дате изменения статуса, отмена попадёт в среду. Витрина продаж магазина устроена иначе. У неё одна строка на день создания заказов, поэтому искать строку для замены нужно в воскресенье."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "select created_day,\n       sum(case when status = 'paid' then amount else 0 end) as paid_rub\nfrom ranked\nwhere pos = 1\ngroup by created_day"}, "sample2": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install -r requirements.txt\npython project.py\ncd shop_73\ndbt build --profiles-dir .\ndbt build --profiles-dir . --vars \"stage: 2\"\ndbt build --profiles-dir . --vars \"stage: 2\"\ndbt build --profiles-dir . --full-refresh --vars \"stage: 2\""}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from collections import Counter\n\n# (день создания, заказ, сумма, статус) в порядке событий\nbefore = [(8,1082,2040,\"paid\"), (8,1017,2860,\"paid\"),\n          (8,1068,4460,\"paid\"), (9,2010,700,\"paid\"),\n          (10,2011,900,\"paid\")]\ndelta = [(8,1017,2860,\"cancelled\"), (9,2010,700,\"cancelled\")]\n\ndef calculate(events):\n    last = {row[1]: row for row in events}\n    totals = {}\n    for day, _, amount, status in last.values():\n        totals.setdefault(day, 0)\n        if status == \"paid\":\n            totals[day] += amount\n    return totals\n\nold = calculate(before)\nfull = calculate(before + delta)\ntouched = {r[0] for r in delta}\n\ndef update(base, days):\n    subset = [r for r in before + delta if r[0] in days]\n    return base | calculate(subset)\n\nfor name, days in [(\"new\", {11}), (\"window\", {10, 11}), (\"keys\", touched)]:\n    result = update(old, days)\n    a, b = Counter(result.items()), Counter(full.items())\n    print(name, result, \"extra\", sum((a-b).values()), \"missing\", sum((b-a).values()))\nassert result == full == {8: 6500, 9: 0, 10: 900}\nassert update(result, touched) == result", "out": "new {8: 9360, 9: 700, 10: 900} extra 2 missing 2\nwindow {8: 9360, 9: 700, 10: 900} extra 2 missing 2\nkeys {8: 6500, 9: 0, 10: 900} extra 0 missing 0"}}, glossary:{"word1": {"t": "Инкрементальная модель", "en": "Incremental model", "d": "Модель, обновляющая часть результата на основе уже построенной таблицы."}, "word2": {"t": "Полная сборка", "en": "Full refresh", "d": "Повторное вычисление всего результата на выбранном срезе."}, "word3": {"t": "Окно", "en": "Lookback window", "d": "Ограниченный период, за который повторяют расчёт."}, "word4": {"t": "Ключ", "en": "Unique key", "d": "Значение, по которому строку обновления сопоставляют с сохранённой строкой."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.py", "Создаёт папку shop_73 с проектом dbt и учебными данными"], ["requirements.txt", "Проверенные версии для Python 3.11"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-7-3-rebuild-dates.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Пересчёт изменившихся дней». Задание — Добавьте во вторую поставку отмену заказа 2011 на 900 ₽. Какие даты войдут в touched и сколько строк останется в витрине? Запишите ожидаемые суммы по порядку. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какие дни попадут в пересчёт». Сравни условия «Только новые даты» и «Все затронутые дни». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Пересчёт изменившихся дней» есть раздел «Если меняется сама дата заказа». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
