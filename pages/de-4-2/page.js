(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["До поставки", "За 180 дней клиент 108 сделал 180 покупок. На них приходится одна тысячная всех строк.", "180 из 180 000", "Собрать статистику", "Доля клиента 108", "0,1%"], ["Крупная партия", "Все новые заказы пришли с одним номером клиента. Сведения о частотах в orders ещё старые.", "180 покупок", "Добавить 60 000", "60 180 из 240 000", "Больше 25%"], ["Поиск заказов", "В первом плане база ожидала сотни заказов. Реальный список оказался гораздо длиннее.", "Прогноз 238", "Фильтр buyer=108", "Факт 60 180", "В 253 раза"], ["Внутренний поиск", "Для каждого номера идём за позициями. За один вызов получаем две строки.", "60 180 заказов", "Поиск по order_id", "2 строки за вызов", "60 180 циклов"], ["Соединение", "Умножаем среднее число строк на количество запусков. Проверяем результат у Nested Loop.", "2 × 60 180", "Nested Loop", "120 360 строк", "Прогноз 474"], ["Общая сумма", "Итоговый агрегат в любом случае вернёт одну строку. В нём уже не видна ошибка отбора.", "120 360 позиций", "Сложить стоимости", "122 961 600 ₽", "1 строка"], ["Новая выборка", "После ANALYZE число заказов осталось тем же. Планировщик заметил частого клиента.", "240 000 заказов", "Обновить статистику", "Прогноз 59 840", "Не хватило 340"], ["Новый план", "База проходит таблицу позиций один раз и проверяет номера по хеш-таблице. Совпадений столько же.", "480 000 позиций", "Hash Join", "120 360 совпадений", "3 236 обращений"]];
  const experiment = ["Как вырастет число поисков", "В первых двух вариантах посчитайте работу вложенного цикла при разном размере партии. Затем сравните два измеренных плана полной поставки.", ["Шаг", "Ожидание или расчёт", "Факт или модель"], [["Без поставки", [["Заказы", "180 дней × 1", "180"], ["Поиски", "1 на заказ", "180"], ["Позиции", "2 на заказ", "360"]], "180 поисков", "Модель для прежнего распределения. Поиск по одному номеру возвращает всего две позиции."], ["Ещё 30 тысяч", [["Заказы", "180 + 30 000", "30 180"], ["Поиски", "1 на заказ", "30 180"], ["Позиции", "2 на заказ", "60 360"]], "30 180 поисков", "Если сохранить вложенный цикл, он вызовет внутренний узел ещё 30 000 раз."], ["60 тысяч до ANALYZE", [["Заказы", "238", "60 180"], ["Позиции", "474", "120 360"], ["Вызовы line_ref", "1 на заказ", "60 180"]], "301 512 обращений", "Первый сохранённый план. Число строк на вызов оценено точно, а вызовов получилось гораздо больше ожидаемого."], ["60 тысяч после ANALYZE", [["Заказы", "59 840", "60 180"], ["Позиции", "119 252", "120 360"], ["Проходы по lines", "1", "1"]], "3 236 обращений", "После анализа тот же набор обработан соединением Hash Join. Позиции прочитаны за один проход."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "4.2";
  const parts = [{"n": "01", "name": "Загрузка", "s": [0, 1]}, {"n": "02", "name": "Заказы", "s": [2, 3]}, {"n": "03", "name": "Позиции", "s": [4, 5]}, {"n": "04", "name": "Новый план", "s": [6, 7]}];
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
 title:"Когда меняется выбор соединения",
 hint:"Обновите долю покупателя. Затем снизьте цену одного поиска до восьми единиц. Выберет ли модель прежний план при точной оценке?",
 controls:[
  ["added","В новой поставке",60000,0,90000,10000,"заказов"],
  ["share","Из них у покупателя 108",100,0,100,5,"%"],
  ["fresh","Учитывать точную новую долю",false],
  ["price","Цена поиска позиций заказа",10,2,20,1,"ед."]
 ],
 render(v,u){
  const all=180000+v.added, selected=180+v.added*v.share/100;
  const estimate=v.fresh?selected:all/1000;
  const costs=n=>[v.price*n,2*all+n];
  const forecast=costs(estimate), actual=costs(selected);
  const pick=forecast[0]<=forecast[1]?0:1, waste=actual[pick]-Math.min(...actual);
  const types=["Вложенный цикл","Хеш-таблица"];
  return {
   result:types[pick]+". По прогнозу "+u.num(estimate)+", по факту "+u.num(selected)+". Лишняя работа "+u.num(waste),
   why:"Для вложенного цикла нужна цена поиска для каждого из "+u.num(selected)+" заказов. Для второго способа к ним добавляется полный проход по "+u.num(2*all)+" позициям. "+(waste?"У выбранного варианта выше фактическая стоимость.":"При заданных ценах смена способа не сэкономит работу.")+" Единицы условны.",
   view:u.table(["Этап","Вложенный цикл","Хеш-таблица"],[["Оценка",...forecast.map(x=>u.num(x))],["Факт",...actual.map(x=>u.num(x))]],[1])+
    u.bars(types.map((t,i)=>[t,actual[i],i===pick?(waste?"red":"teal"):"blue",u.num(actual[i])+" ед."])),
   tone:waste?"bad":estimate!==selected?"warn":"ok"
  };
 },
 tests:[[{},"Лишняя работа 61620"],[{fresh:true},"Хеш-таблица. По прогнозу 60180"],[{fresh:true,price:8},"Вложенный цикл"],[{share:50},"по факту 30180"],[{added:0},"По прогнозу 180"],[{share:100,added:30000},"Лишняя работа 0"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Где в сцене впервые видна ошибка оценки объёма?", "opts": [["В результате SUM"], ["При отборе заказов 108", 1], ["В числе позиций одного заказа"]], "why": "Оценка 238 расходится с 60 180. У каждого заказа две позиции, а сумма по-прежнему занимает одну строку."},
    q2: {"sec": "code", "q": "Сколько позиций передал узел при двух строках на каждом запуске?", "opts": [["2"], ["60 180"], ["120 360", 1]], "why": "Среднее умножаем на число циклов. В этом опыте у каждого заказа ровно две позиции.", "code": "actual rows=2 loops=60180", "lang": "python"},
    q3: {"sec": "method", "q": "Какая команда обновила сведения о частоте клиента?", "opts": [["ANALYZE orders", 1], ["EXPLAIN SELECT"], ["SELECT SUM(part)"]], "why": "Отдельная команда ANALYZE собирает статистику. Просмотр плана и обычный подсчёт её не заменяют."},
    q4: {"sec": "method", "q": "Почему нельзя сложить длительности всех узлов?", "opts": [["Время в плане всегда условное"], ["У родительской операции уже учтена работа дочерних", 1], ["У всех узлов один запуск"]], "why": "Стоимость и время различаются. При сложении вложенных длительностей возникнет повторный учёт независимо от числа циклов."},
    q5: {"sec": "method", "q": "Что стало больше во втором плане?", "opts": [["Число совпадений"], ["Число повторных поисков по line_ref"], ["Число чтений в буфер", 1]], "why": "Чтений стало 2 787 вместо 2 104. Совпадений по-прежнему 120 360, повторный поиск заменён полным проходом."},
    q6: {"sec": "method", "q": "Что означает cost=3168 в плане?", "opts": [["Оценку в условных единицах", 1], ["Точный ответ в миллисекундах"], ["Число заказов"]], "why": "По стоимости планировщик сравнивает варианты. Количество строк и замеры времени указываются отдельно."}
  };
  window.PAGE = {
    id:"de-4-2", short:"DE-04", title:"План запроса и статистика", where:"модуль «Дата инженерия», тема 04 «Как база выполняет запрос», страница 4.2",
    aiData:"Возьмём 180 000 заказов из предыдущего урока. У клиента 108 каждый день по одному заказу, всего 180 за 180 дней. Его доля составляет 0,1%. Запустим `ANALYZE orders`, чтобы база собрала статистику для такой таблицы [2].",
    scene: {parts, mount, info:"План и статистика", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Если у человека два заказа, удобно найти каждый по номеру и прочитать его позиции. Представьте, что по номерам придётся обращаться к таблице позиций шестьдесят тысяч раз. Возможно, теперь проще пройти её целиком за один раз."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from pathlib import Path\nimport re\n\n# Читаем именно приложенный текстовый формат PostgreSQL 16.\nsaved = Path(\"plan.txt\").read_text(encoding=\"utf-8\")\nplans = saved.split(\"QUERY PLAN\")[1:]\npattern = re.compile(r\"rows=(\\d+).*actual rows=(\\d+) loops=(\\d+)\")\n\ndef counts(plan, node):\n    line = next(s for s in plan.splitlines() if node in s)\n    estimate, rows, loops = map(int, pattern.search(line).groups())\n    return estimate, rows, loops\n\nfor step, plan in enumerate(plans):\n    expected, actual, loops = counts(plan, \"Bitmap Heap Scan on orders\")\n    print(\"Оценка и факт:\", expected, actual, \"отношение\", round(actual/expected, 2))\n    assert actual == 60_180 and loops == 1\n    join = \"Nested Loop\" if step == 0 else \"Hash Join\"\n    _, total, _ = counts(plan, join)\n    assert total == 2*actual\n    hit, read = map(int, re.search(r\"local hit=(\\d+) read=(\\d+)\", plan).groups())\n    print(join, \"строк:\", total, \"обращений:\", hit+read)\n\n_, rows, loops = counts(plans[0], \"Index Scan using line_ref\")\nprint(\"Позиции:\", rows, \"×\", loops, \"=\", rows*loops)\nassert (rows, loops) == (2, 60_180)", "out": "Оценка и факт: 238 60180 отношение 252.86\nNested Loop строк: 120360 обращений: 301512\nОценка и факт: 59840 60180 отношение 1.01\nHash Join строк: 120360 обращений: 3236\nПозиции: 2 × 60180 = 120360"}}, glossary:{"word1": {"t": "Планировщик", "en": "Planner", "d": "Часть базы, которая сравнивает возможные способы исполнения запроса."}, "word2": {"t": "Статистика", "en": "Statistics", "d": "Сводные сведения о таблице и распределении значений."}, "word3": {"t": "План запроса", "en": "Query plan", "d": "Дерево операций, выбранных для получения результата."}, "word4": {"t": "Соединение вложенными циклами", "en": "Nested loop join", "d": "Для каждой строки внешнего входа запускается поиск на внутреннем."}, "word5": {"t": "Хеш-таблица", "en": "Hash table", "d": "Структура для быстрого поиска совпадений по ключу."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["plan.sql", "Генератор заказов, загрузка и два запроса PostgreSQL"], ["plan.txt", "Планы до и после ANALYZE с реальными счётчиками"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-4-2-estimate-vs-actual.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «План запроса и статистика». Задание — В строке дополнительной загрузки замените верхнюю границу `59999` на `29999`. Сколько заказов и позиций найдётся у клиента 108? Определите ожидаемую сумму и проверьте её последним запросом. Изучите первый план до обновления статистики. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как вырастет число поисков». Сравни условия «Без поставки» и «60 тысяч после ANALYZE». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «План запроса и статистика» есть раздел «Когда свежей статистики мало». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
