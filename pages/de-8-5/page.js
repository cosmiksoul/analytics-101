(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Контроль воскресенья", "Поставщик подтвердил сумму всех отделений. Восстанавливать будем конкретный день, а не всю историю.", "8 марта", "Контроль кассы", "Ожидаем 6 500 ₽", "1 раздел"], ["Сайт теряет ноль", "Сумма одного файла уменьшилась в десять раз. Имя файла и количество частей прежние.", "web", "4 460 → 446", "3 имени на месте", "Тип верный"], ["Поиск в Airflow", "Открываем экземпляр обработки сайта и проверяем, что именно прочитано. Успех чтения не подтверждает сумму.", "process · web", "Журнал попытки", "446 ₽", "Файл прочитан"], ["Поиск в Dagster", "Находим тот же день в исходном наборе. В нём север, юг и сайт.", "parts", "2026-03-08", "2 040, 0 и 446", "3 источника"], ["Проверка формы", "Все три числа допустимы по типу и знаку. Промежуточный актив успешно вычислен.", "parts", "checked", "3 целых числа", "Форма верна"], ["Сверка итога", "Дневной результат получен, но расходится с кассой. Останавливаем последующую выдачу.", "2 486 ₽", "total_matches", "Ожидали 6 500 ₽", "Минус 4 014 ₽"], ["Повтор раздела", "Поставщик заменил ошибочное число. Повторяем три функции только для воскресенья.", "web · 4 460 ₽", "8 марта", "sales_daily", "6 500 ₽"], ["Проверка соседей", "У независимых дневных итогов суббота и понедельник остаются прежними. Проверяем их суммы без пересчёта.", "7 марта · 500 ₽", "8 марта · 6 500 ₽", "9 марта · 700 ₽", "3 верных дня"]];
  const experiment = ["Какие результаты зависят от недели", "Выберите ошибочное значение и формулу отчёта. Сравните состав разделов до и после исправления.", ["Раздел", "Было, ₽", "После, ₽"], [["День · ошибка 8 марта", [["7 марта", "500", "500"], ["8 марта", "2 486", "6 500"], ["9 марта", "700", "700"]], "Пересчитать 8 марта", "Прямой дневной итог зависит только от своего дня. Для него повторяем три вычисления."], ["Двое суток · ошибка 8 марта", [["8 марта", "2 986", "7 000"], ["9 марта", "3 186", "7 200"]], "Пересчитать 8 и 9 марта", "Обе формулы используют воскресенье. Сами исходные данные понедельника исправлять не требуется."], ["День · ошибка 9 марта", [["7 марта", "500", "500"], ["8 марта", "6 500", "6 500"], ["9 марта", "70", "700"]], "Пересчитать 9 марта", "Если ноль потерян у понедельника, воскресный дневной итог останется прежним."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "8.5";
  const parts = [{"n": "01", "name": "Дефект", "s": [0, 1]}, {"n": "02", "name": "Раздел", "s": [2, 3]}, {"n": "03", "name": "Проверка", "s": [4, 5]}, {"n": "04", "name": "Возврат", "s": [6, 7]}];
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
 title:"До какой даты дойдёт исправление",
 hint:"Укажите повреждённый дневной раздел и длину окна. Найдите все полные итоги, в которые входит ошибка.",
 controls:[
  ["day","Повреждённый день марта",8,7,11,1],
  ["span","Сколько суток складывает отчёт",3,1,3,1],
  ["gap","Сколько не попало в день","receipt",[["receipt","Ошибка на сайте"],["100","100 ₽"],["200","200 ₽"],["all","Весь день"]]]
 ],
 render(v,u){
  const amount=[500,6500,700,400,300],days=[7,8,9,10,11];
  const delta=v.gap==="receipt"?(v.day===8?4014:Math.round(amount[v.day-7]*.9)):v.gap==="all"?amount[v.day-7]:Number(v.gap);
  const before=amount.map((a,i)=>i===v.day-7?a-delta:a);
  const windows=days.slice(v.span-1).map(d=>{
   const inputs=days.slice(d-6-v.span,d-6);
   const sum=x=>inputs.reduce((s,k)=>s+x[k-7],0);
   return {d,inputs,old:sum(before),fresh:sum(amount)};
  });
  const hit=windows.filter(w=>w.old!==w.fresh);
  const matrix=u.table(["Итог","Дни на входе","Было, ₽","Стало, ₽"],windows.map(w=>[w.d,w.inputs.join(" + "),u.num(w.old),u.num(w.fresh)]),windows.flatMap((w,i)=>w.old!==w.fresh?[i]:[]));
  return {result:"Затронуто итогов "+hit.length+" из "+windows.length+" · недостача за день "+u.num(delta)+" ₽",
   tone:"ok",why:"Нужны даты "+hit.map(w=>w.d).join(", ")+" марта. "+(hit.length>1?"Одна и та же недостача вошла в несколько итогов. Складывать её повторно нельзя.":"В выбранном календаре нужен один итог.")+(v.gap==="receipt"&&v.day!==8?" Для других дней моделируем потерю нуля во всей дневной сумме.":""),
   view:u.strip(days.map(d=>[d+" мар.",d===v.day?"red":"blue",u.num(before[d-7])+" ₽"]))+matrix};
 },
 tests:[[{},"2 из 3 · недостача за день 4014"],[{day:9,gap:"100"},"3 из 3 · недостача за день 100"],[{span:2},"2 из 4"],[{span:1},"1 из 5"],[{day:11,gap:"all"},"1 из 3 · недостача за день 300"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене checked пропустил 446?", "opts": [["Потому что это допустимое целое число", 1], ["Потому что файл отсутствовал"], ["Потому что касса подтвердила 446"]], "why": "На этом этапе проверяют только форму. Независимая сверка суммы произойдёт позже."},
    q2: {"sec": "code", "q": "Что обозначает параметр checked в функции актива?", "opts": [["Имя запуска"], ["Входной актив", 1], ["Настройку времени"]], "why": "В этой модели параметр связывает функцию с результатом другого актива.", "code": "def sales_daily(checked):", "lang": "python"},
    q3: {"sec": "method", "q": "Что покажет успешная материализация без сведений о проверке?", "opts": [["Все данные полны"], ["Отчёт уже открыт"], ["Получено значение актива", 1]], "why": "У вычисленного значения могут быть ошибки. Успех проверки и выдача читателям требуют отдельного подтверждения."},
    q4: {"sec": "method", "q": "Какой период затронут при ошибке 8 марта и сумме за текущий и предыдущий день?", "opts": [["Только 7 марта"], ["8 и 9 марта", 1], ["Все дни до 8 марта"]], "why": "Воскресенье входит в две пары дней. В прошлые периоды оно не входит."},
    q5: {"sec": "method", "q": "Что исправит повтор только итогового сложения на том же ошибочном входе?", "opts": [["Ничего, снова выйдет 2 486 ₽", 1], ["Вернёт потерянный ноль"], ["Заменит исходный файл"]], "why": "При неизменной функции и тех же входах получается то же значение. Нужна исправленная поставка."}
  };
  window.PAGE = {
    id:"de-8-5", short:"DE-08", title:"Тот же процесс в Dagster", where:"модуль «Дата инженерия», тема 08 «Оркестрация в Airflow», страница 8.5",
    aiData:"7 марта две точки сообщили 300 и 200 ₽, всего 500 ₽. На следующий день север передал 2 040 ₽, юг ноль и сайт 4 460 ₽. На 9 марта в упражнении есть только 700 ₽ сайта. Два соседних дня добавлены специально, чтобы увидеть, какие результаты изменятся при исправлении воскресенья.",
    scene: {parts, mount, info:"Разделы данных в Dagster", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Дежурному удобно начать с задачи чтения сайта. Он найдёт журнал попыток, адрес файла и время обработки. Аналитик начнёт с другого конца. Ему нужно проверить, когда в последний раз менялась строка за 8 марта и по каким данным её посчитали."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "@dg.asset(partitions_def=days)\ndef sales_daily(checked):\n    return sum(checked.values())"}, "sample2": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install dagster==1.12.6\npython shop_assets.py"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "good = {7: [300, 200], 8: [2040, 0, 4460], 9: [700]}\nbad = {**good, 8: [2040, 0, 446]}\nexpected = {7: 500, 8: 6500, 9: 700}\n\ndef daily(parts):\n    assert all(type(v) is int and v >= 0 for v in parts)\n    return sum(parts)\n\ndef totals(source):\n    return {day: daily(parts) for day, parts in source.items()}\n\ndef rolling(days):\n    return {d: days[d-1] + days[d] for d in days if d-1 in days}\n\nbefore = totals(bad)\nafter = totals(good)\nprint(\"form ok\", before[8], \"matches\", before[8] == expected[8])\nassert after == expected\nfor label, a, b in [(\"daily\", before, after),\n                    (\"two days\", rolling(before), rolling(after))]:\n    changes = [(d, a[d], b[d]) for d in a if a[d] != b[d]]\n    print(label, changes)\n    assert len(changes) == (1 if label == \"daily\" else 2)", "out": "form ok 2486 matches False\ndaily [(8, 2486, 6500)]\ntwo days [(8, 2986, 7000), (9, 3186, 7200)]"}}, glossary:{"word1": {"t": "Актив данных", "en": "Data asset", "d": "Именованный результат, для которого описаны способ получения и зависимости."}, "word2": {"t": "Материализация", "en": "Materialization", "d": "Получение значения актива при выполнении его вычисления."}, "word3": {"t": "Раздел", "en": "Partition", "d": "Часть набора с собственным ключом, которую можно вычислить отдельно."}, "word4": {"t": "Проверка актива", "en": "Asset check", "d": "Условие качества, привязанное к конкретному результату."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["shop_assets.py", "Материализация раздела и проверка суммы в Dagster 1.12.6"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-8-5-dagster-assets.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Тот же процесс в Dagster». Задание — Поставщик исправил сумму за субботу 7 марта с 500 до 550 ₽. Назовите затронутые результаты за 8 и 9 марта для обычной и двухдневной витрин. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какие результаты зависят от недели». Сравни условия «День · ошибка 8 марта» и «День · ошибка 9 марта». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Тот же процесс в Dagster» есть раздел «Как сравнивать системы на своей задаче». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
