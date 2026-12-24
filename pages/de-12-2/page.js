(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Готовим таблицу", "У каждой покупки есть магазин, день, сумма и примечание. По порядку номеров формируем три входных раздела.", "12 покупок", "По 4 записи", "3 раздела", "4 поля"], ["Задаём условие", "Пока пользователь описывает вычисление, можно рассмотреть все нужные поля вместе. Примечание не понадобится.", "DataFrame", "Дни 1–3", "План с фильтром", "Без примечания"], ["Начинаем действие", "Программа попросила вернуть итоговые строки. В каждой четвёрке отпадает покупка четвёртого дня.", "3 раздела", "По 3 покупки", "9 подходящих", "Запрос запущен"], ["Местная сумма", "В первой четвёрке покупка на 40 ₽ не попала в расчёт. Из остальных двух для магазина 0 получается ровно 40 ₽.", "10, 20, 30", "10 + 30 и 20", "40 и 20 ₽", "Две записи"], ["Все разделы", "В каждом разделе по два магазина. До обмена удалось сократить девять покупок до шести промежуточных строк.", "3 части", "По 2 ключа", "6 частичных сумм", "6 записей"], ["Обмен по магазину", "Отправляем все частичные суммы с одним номером магазина в один раздел. Физический план показывает Exchange.", "Ключ shop", "Перераспределение", "2 раздела", "210 байт"], ["Итог за период", "Сложим три значения для каждого магазина. Проверим полученные суммы через DuckDB.", "40, 120, 200", "20, 60, 100", "360 и 180 ₽", "2 магазина"], ["Другой вопрос", "Добавим день в ключ результата. Теперь объединять покупки внутри одной четвёрки труднее.", "Магазин и день", "9 частичных сумм", "3 строки итога", "282 байта"]];
  const experiment = ["Какая правка изменит объём обмена", "Переставьте фильтр и выбор полей. Затем добавьте день в группировку. Сравните счётчики из сохранённых физических планов.", ["Этап", "Строк", "Байт обмена"], [["Сначала фильтр", [["После отбора", "9", "—"], ["Обмен", "6", "210"], ["Ответ", "2", "—"]], "360 и 180 ₽", "Перед обменом в каждой части объединились две покупки магазина 0."], ["Сначала поля", [["Проекция на входе", "12", "—"], ["После отбора", "9", "—"], ["Обмен", "6", "210"], ["Ответ", "2", "—"]], "Те же 210 байт", "Проекция на входе описывает исходный текст. Оптимизатор поместил фильтр к источнику, как и в первом плане."], ["По каждому дню", [["После отбора", "9", "—"], ["Обмен", "9", "282"], ["Ответ", "3", "—"]], "150, 210 и 180 ₽", "Две покупки магазина 0 за разные дни уже нельзя сложить до передачи. Появилось три дополнительных записи."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "12.2";
  const parts = [{"n": "01", "name": "Запрос", "s": [0, 1]}, {"n": "02", "name": "На месте", "s": [2, 3]}, {"n": "03", "name": "Обмен", "s": [4, 5]}, {"n": "04", "name": "Результат", "s": [6, 7]}];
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
  title:'Сколько сумм пересечёт границу обмена',
  hint:'Увеличьте число входных разделов с трёх до шести. Удастся ли ещё сложить два чека магазина в одной части?',
  controls:[
    ['parts','Входных разделов','3',[['2','2'],['3','3'],['4','4'],['6','6']]],
    ['day','Брать дни с 1-го по',3,1,4,1],
    ['daily','Включить день в ключ',false],
    ['filter','Порядок в программе','first',[['first','Фильтр, затем поля'],['last','Поля, затем фильтр']]]
  ],
  render(v,u){
    const parts=Number(v.parts), size=12/parts, local=[], totals={};
    let selected=0, moved=0;
    for(let p=0;p<parts;p++){
      const buckets={};let n=0;
      for(let i=p*size;i<(p+1)*size;i++){
        const day=i%4+1;
        if(day>v.day)continue;
        const key=String(i%2)+(v.daily?'·'+day:'');
        buckets[key]=(buckets[key]||0)+(i+1)*10;
        selected++;n++;
      }
      for(const [key,total] of Object.entries(buckets))totals[key]=(totals[key]||0)+total;
      moved+=Object.keys(buckets).length;
      local.push([p+1,n,Object.values(buckets).join(' + ')||'—',Object.keys(buckets).length]);
    }
    const filter='d ≤ '+v.day, keys=v.daily?'shop, d':'shop';
    const selectedNames=v.daily?'shop, amount, d':'shop, amount';
    const query=v.filter==='first'?'filter('+filter+').select('+selectedNames+')':'select(shop, amount, d).filter('+filter+')';
    return {
      result:'Чеков '+selected+' · в обмене '+moved+' · итогов '+Object.keys(totals).length,
      why:(selected===moved?'Местное сложение не сократило число строк. ':'После местного сложения передаём на '+(selected-moved)+' стр. меньше. ')+
       (parts===3&&v.day===3?'В плане этого варианта Spark записал для обмена '+(v.daily?282:210)+' байт.':'Для такой раскладки считаем записи. Объём в байтах нужно измерить.'),
      view:u.code(query+'\ngroupBy('+keys+').sum(amount)')+
        u.table(['Часть','Чеков','Суммы, ₽','Строк'],local)+
        u.flow([['Вход','12'],['Фильтр',String(selected)],['Обмен',String(moved),'gold'],['Ответ',String(Object.keys(totals).length),'teal']])+
        u.code((v.daily?'Магазин·день':'Магазин')+' → сумма\n'+Object.entries(totals).map(([k,x])=>k+' → '+x+' ₽').join('\n'))
    };
  },
  tests:[[{},'Чеков 9 · в обмене 6 · итогов 2'],[{parts:'6'},'в обмене 9 · итогов 2'],[{daily:true,filter:'last'},'в обмене 9 · итогов 3'],[{day:1},'Чеков 3 · в обмене 3 · итогов 1']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене из девяти строк получились шесть перед обменом?", "opts": [["Пропали три заказа"], ["В каждом разделе сложили значения по магазину", 1], ["Вычли сумму дня 4 после обмена"]], "why": "Девять строк уже подходят по дате. Каждый из трёх разделов свёл их к двум ключам."},
    q2: {"sec": "code", "q": "Какой вызов возвращает строки управляющей программе?", "opts": [["q.collect()", 1], ["q.groupBy(\"shop\")"], ["q.explain()"]], "why": "Группировка формирует описание, explain показывает план. За итоговыми строками обращается collect.", "code": "result = sorted(tuple(row) for row in q.collect())", "lang": "python"},
    q3: {"sec": "method", "q": "Куда смотреть, чтобы проверить перенос фильтра оптимизатором?", "opts": [["Только на порядок вызовов"], ["Только на первую строку ответа"], ["В оптимизированный и физический планы", 1]], "why": "Исходный порядок может измениться. Планы позволяют сравнить расположение Filter и Project."},
    q4: {"sec": "method", "q": "Что измеряют 210 байт?", "opts": [["Размер всей таблицы"], ["Запись для обмена в этом запуске", 1], ["Сетевой трафик между двумя серверами"]], "why": "Это счётчик промежуточной записи Spark. В опыте использована одна машина."},
    q5: {"sec": "method", "q": "При двух выходных разделах по одному магазину в каждом гарантировано?", "opts": [["Да, потому что магазинов два"], ["Да, после сортировки ответа"], ["Нет, разные ключи могут попасть вместе", 1]], "why": "Способ распределения обязан собрать одинаковые ключи. Разные ключи могут дать один номер раздела."}
  };
  window.PAGE = {
    id:"de-12-2", short:"DE-12", title:"Когда Spark начинает вычисления", where:"модуль «Дата инженерия», тема 12 «Когда данные не помещаются в память», страница 12.2",
    aiData:"В первом опыте возьмём двенадцать синтетических покупок на 10, 20, 30 ₽ и так далее до 120 ₽. Пронумеруем их от 0 до 11. Магазин выбираем по остатку от деления номера на два. День повторяет последовательность 1, 2, 3, 4. Для каждой покупки сформируем ещё и примечание с номером, которым никто в расчёте не пользуется.",
    scene: {parts, mount, info:"План Spark", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В списке Python вызов сортировки сразу меняет порядок элементов. В Spark выражение `frame.filter(\"d <= 3\")` обычно только добавляет условие к описанию будущего запроса. Его результат можно передать следующему шагу и успеть заметить, что для всей задачи половина исходных столбцов вовсе не понадобится."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from collections import Counter\n\nrows = [(i % 2, i % 4 + 1, 10 * (i + 1)) for i in range(12)]\n\n\ndef process(parts, by_day=False):\n    partials = []\n    for start in range(0, 12, 12 // parts):\n        local = Counter()\n        for shop, day, value in rows[start:start + 12 // parts]:\n            if day <= 3:\n                key = (shop, day) if by_day else shop\n                local[key] += value\n        partials.append(local)\n    final = Counter()\n    for group in partials:\n        final.update(group)\n    return sum(len(p) for p in partials), dict(sorted(final.items()))\n\n\nfor count, daily in [(3, False), (3, True), (6, False)]:\n    print(count, \"по дням\" if daily else \"за период\", *process(count, daily))\nassert process(3) == (6, {0: 360, 1: 180})\nassert process(3, True) == (9, {(0, 1): 150, (0, 3): 210, (1, 2): 180})", "out": "3 за период 6 {0: 360, 1: 180}\n3 по дням 9 {(0, 1): 150, (0, 3): 210, (1, 2): 180}\n6 за период 9 {0: 360, 1: 180}"}}, glossary:{"word1": {"t": "Преобразование", "en": "Transformation", "d": "Операция, которая добавляет шаг в описание вычисления."}, "word2": {"t": "Отложенное выполнение", "en": "Lazy evaluation", "d": "Выполнение описанной работы при запросе результата."}, "word3": {"t": "Физический план", "en": "Physical plan", "d": "Выбранные механизмы и порядок выполнения запроса."}, "word4": {"t": "Раздел", "en": "Partition", "d": "Часть набора, которую в пределах стадии обрабатывает одна задача."}, "word5": {"t": "Обмен", "en": "Shuffle", "d": "Перераспределение промежуточных записей между разделами."}, "word6": {"t": "Стадия", "en": "Stage", "d": "Набор задач одного этапа распределённого вычисления."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["plans.py", "Выполняет три запроса PySpark, проверяет строки через DuckDB и выводит показатели обмена."], ["plans.txt", "Фактические планы и счётчики локального запуска Spark 4.0.3."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-12-2-spark-plan.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Когда Spark начинает вычисления». Задание — Вызовите `process(1)` на всех двенадцати записях. Сколько местных итогов получилось? Означает ли это, что Spark обязан передавать их между разделами? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какая правка изменит объём обмена». Сравни условия «Сначала фильтр» и «По каждому дню». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Когда Spark начинает вычисления» есть раздел «Когда стоит проверять кластер». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
