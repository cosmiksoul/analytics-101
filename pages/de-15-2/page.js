(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Чистая папка", "На компьютере коллеги есть только проект и Python. Встроенная SQLite создаст базу при первом запуске.", "Файлы проекта", "python run.py", "shop-demo.sqlite", "45 000 ₽"], ["Новая серия", "Начнём отдельно с первой из трёх версий. Сверяем ключи событий в реестре.", "Срез 09", "35 событий", "16 заказов", "Вход принят"], ["Кандидат", "После выбора последних состояний получаем по строке на дату создания. Покупателей в результате нет.", "16 заказов", "Группировка", "3 дня", "49 120 ₽"], ["Приёмка", "Проверяем обе разницы, чтобы найти и лишние, и отсутствующие строки.", "Три строки", "EXCEPT ALL в обе стороны", "0 расхождений", "Можно выдать"], ["Версия 10", "Два новых события затрагивают разные дни. Строка за седьмое остаётся прежней.", "37 событий", "6 и 8 марта", "2 изменения", "47 860 ₽"], ["Подтверждение", "В той же транзакции обновляем границу отчёта. Читатель увидит обе части.", "Дни и срез", "COMMIT", "Версия 10", "Вместе"], ["Повтор версии", "Снова считаем те же три результата. Все они уже есть в таблице в точности.", "Версия 10", "Сравнение", "Ничего не записано", "0 строк"], ["Чтение", "На начало двенадцатого поменялось только восьмое число. Проверяем три суммы от имени аналитика.", "Версия 12", "1 обновление", "3 дня доступны", "45 000 ₽"]];
  const experiment = ["Сколько дней пришлось записать", "В каждом варианте расчёт охватывает три дня. Предскажите число операций записи дней при переходе с версии 09 к 10 и повторе версии 10.", ["Дата", "Первый переход", "Повтор"], [["Полная запись", [["6 марта", "Запись", "Запись"], ["7 марта", "Запись", "Запись"], ["8 марта", "Запись", "Запись"]], "3 и 3 дня", "Каждая выдача заменяет результат целиком, даже если часть значений совпадает."], ["Только изменения", [["6 марта", "Запись", "Без записи"], ["7 марта", "Без записи", "Без записи"], ["8 марта", "Запись", "Без записи"]], "2 и 0 дней", "Оплата и отмена изменили два дня. Повторная поставка не изменила ни одного."], ["Только восьмое", [["6 марта", "Пропуск", "Пропуск"], ["7 марта", "Без записи", "Без записи"], ["8 марта", "Запись", "Без записи"]], "Ошибка 5 720 ₽", "Если считать затронутым лишь последний день, старая оплата 1032 останется в таблице. Такую выдачу нужно отклонить."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "15.2";
  const parts = [{"n": "01", "name": "Проект", "s": [0, 1]}, {"n": "02", "name": "Сборка", "s": [2, 3]}, {"n": "03", "name": "Приёмка", "s": [4, 5]}, {"n": "04", "name": "Повтор", "s": [6, 7]}];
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
 title:'Остановите публикацию между записями',hint:'Одна попытка в уже заполненной базе. Сравните строки, подготовленные к записи, с тем, что останется после завершения или обрыва.',
 controls:[['pass','Версии на начало марта','10-12',[['09-10','9 → 10'],['10-12','10 → 12'],['12-12','12 → 12']]],['all','Переписать все дни',false],['atomic','Подтвердить данные и дату вместе',true],['crash','Остановить до смены даты',false]],
 render(v,u){
 const [prev,next]=v.pass.split('-'),snap={'09':[27240,16980,4900],10:[21520,16980,9360],12:[21520,16980,6500]},a=snap[prev],b=snap[next],changed=a.flatMap((x,i)=>x!==b[i]||v.all?[i]:[]),back=v.crash&&v.atomic,shown=back?a:b,cut=v.crash?prev:next;
 const ok=shown.every((x,i)=>x===snap[cut][i]);
 return {view:u.table(['День','Было','План','Видно'],a.map((x,i)=>[(6+i)+'.03',u.num(x),u.num(b[i]),u.num(shown[i])]),changed)+u.line([['Дни',changed.length?'К записи — '+changed.length:'Отличий нет','blue'],['Срез',v.crash?'Дата осталась прежней':'Записана дата '+cut+'.03',v.crash?'gold':'teal'],['Итог',back?'Откат':ok?'Значения согласованы':'Данные расходятся с датой',ok?'teal':'red']]),
 result:'Видно '+u.num(shown.reduce((s,x)=>s+x))+' ₽ · '+cut+'.03 · к записи '+changed.length,
 why:!ok?'Строки подтверждены отдельно. Отчёт показывает новые суммы под старой датой.':back?'Исключение отменило всю транзакцию. Читатель видит исходную версию.':prev===next?'Обе версии совпадают. Такой повтор не позволит обнаружить ошибку раздельного подтверждения.':v.atomic?'Обе части сменились вместе. Проверьте тот же переход при остановке.':'В этот раз два подтверждения прошли. Теперь оборвите работу между ними.',tone:!ok?'bad':v.crash||!v.atomic?'warn':'ok'}
 },tests:[[{},'45 000 ₽ · 12.03 · к записи 1'],[{crash:true},'47 860 ₽ · 10.03'],[{crash:true,atomic:false},'45 000 ₽ · 10.03'],[{pass:'09-10'},'47 860 ₽ · 10.03 · к записи 2'],[{pass:'12-12'},'к записи 0'],[{pass:'12-12',all:true},'к записи 3']]};
  const questions = {
    q1: {"sec": "idea", "q": "Почему при переходе к версии 10 записали два дня?", "opts": [["Два разных изменения затронули шестое и восьмое", 1], ["В магазине два клиента"], ["Таков предел SQLite"]], "why": "Отмена 1032 и оплата 1068 относятся к разным дням создания."},
    q2: {"sec": "code", "q": "Какая проверка поймает отсутствующую строку кандидата?", "opts": [["Только кандидат минус эталон"], ["Эталон минус кандидат", 1], ["Сортировка"]], "why": "Отсутствующая строка найдётся в эталоне и не найдётся в кандидате.", "code": "SELECT * FROM de15_in.expected EXCEPT ALL SELECT * FROM de15_work.candidate", "lang": "sql"},
    q3: {"sec": "method", "q": "Что должно быть видно после остановки до подтверждения?", "opts": [["Новая дата со старыми днями"], ["Пустая таблица"], ["Предыдущая согласованная версия", 1]], "why": "Обновление даты и строк объединено транзакцией."},
    q4: {"sec": "method", "q": "Почему повтор версии 10 при частичной записи даёт ноль?", "opts": [["Таблица уже содержит те же значения", 1], ["Вход пуст"], ["Проект удалён"]], "why": "Повторное вычисление состоялось, а обновлять итог не пришлось."},
    q5: {"sec": "method", "q": "Что даёт запуск в чистой папке?", "opts": [["Обещание скорости на любых объёмах"], ["Проверку комплектности и инструкции", 1], ["Проверку всех сетевых сбоев"]], "why": "Так обнаружатся лишние зависимости от сохранённого состояния автора."}
  };
  window.PAGE = {
    id:"de-15-2", short:"DE-15", title:"Собрать и передать витрину", where:"модуль «Дата инженерия», тема 15 «Итоговый проект. Витрина продаж», страница 15.2",
    aiData:"Аналитик открывает итоговую таблицу. Разработчику из вашей команды нужны ещё два ответа. Из какого файла получилась каждая версия? Что именно переписали в таблице при её публикации? Предложите коллеге независимо пройти цепочку от первой поставки до последней.",
    scene: {parts, mount, info:"Передача витрины", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В распакованной папке проекта выполните `python run.py`. Появится локальная база `shop-demo.sqlite`. За 6, 7 и 8 марта на начало двенадцатого в ней должны быть суммы 21 520, 16 980 и 6 500 ₽. Вместе ровно 45 000 ₽. Начать можно с компьютера, на котором установлен только Python 3.11 со стандартной библиотекой."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "(SELECT * FROM de15_work.candidate\n EXCEPT ALL SELECT * FROM de15_in.expected)\nUNION ALL\n(SELECT * FROM de15_in.expected\n EXCEPT ALL SELECT * FROM de15_work.candidate)"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT c.cut, d.day, d.orders, d.paid, d.sales\nFROM daily AS d\nJOIN current_cut AS c ON c.id = 1\nORDER BY d.day;"}, "sample3": {"title": "Команды терминала", "lang": "text", "code": "python run.py --cut 09 --db demo.sqlite\npython run.py --cut 10 --partial --db demo.sqlite\npython run.py --cut 10 --partial --db demo.sqlite\npython -m unittest -v test_project"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\nfrom core import run, visible\n\nfull = sqlite3.connect(\":memory:\")\npartial = sqlite3.connect(\":memory:\")\ncounts = []\nfor cut in (\"09\", \"10\", \"10\", \"12\"):\n    a = run(full, cut)\n    b = run(partial, cut, partial=True)\n    assert visible(full) == visible(partial)\n    counts.append((len(a), len(b)))\n    print(cut, len(a), len(b), \"итог\", sum(row[3] for row in visible(full)))\n\nassert counts == [(3, 3), (3, 2), (3, 0), (3, 1)]\nfull.close()\npartial.close()", "out": "09 3 3 итог 49120\n10 3 2 итог 47860\n10 3 0 итог 47860\n12 3 1 итог 45000"}}, glossary:{"word1": {"t": "Полный снимок", "en": "full snapshot", "d": "Полный договорённый набор данных на выбранный момент."}, "word2": {"t": "Кандидат на публикацию", "en": "candidate table", "d": "Промежуточная версия отчёта, которую ещё предстоит проверить."}, "word3": {"t": "Частичная запись", "en": "partial write", "d": "Обновление только тех итоговых строк, которые отличаются от опубликованных."}, "word4": {"t": "Транзакция", "en": "transaction", "d": "Группа действий, которую база подтверждает или отменяет как единое целое."}, "word5": {"t": "Плановый интервал", "en": "data interval", "d": "Период данных, связанный с конкретным запуском по расписанию."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.zip", "Полный проект с README, SQL, dbt, Airflow, тестами и протоколом"], ["core.py", "Проверка поставки и запись в SQLite"], ["orders.csv", "Реестр заказов с суммами"], ["events-09.csv", "Срез истории на начало 9 марта"], ["events-10.csv", "Срез истории на начало 10 марта"], ["events-12.csv", "Срез истории на начало 12 марта"], ["manifest.csv", "Контрольные пары номера и времени по срезам"], ["expected.csv", "Эталон всех дней"], ["incident.csv", "Повреждённая поставка для разбора"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-15-2-sales-delivery.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Собрать и передать витрину». Задание — Начните с чистой версии 09. Перейдите к 12 без промежуточной выдачи 10 и повторите 12. Какие даты обновятся при частичной записи и почему? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько дней пришлось записать». Сравни условия «Полная запись» и «Только восьмое». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Собрать и передать витрину» есть раздел «Сколько работы сэкономила частичная запись». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
