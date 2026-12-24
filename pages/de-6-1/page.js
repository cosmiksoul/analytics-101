(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Покупатель платит", "В 00:09:59 касса принимает оплату заказа, созданного в воскресенье. Состояние сайта меняется сразу.", "1068 · создан", "Запись в журнал", "1068 · оплачен", "4 460 ₽"], ["Открывается отчёт", "К 00:12 аналитик получил только полуночный срез. В нём третья покупка ещё ждёт оплаты.", "Экран · 00:12", "Срез до 00:00", "2 оплаты из 3", "4 900 ₽"], ["Источник готовит порцию", "В 00:15 источник подтверждает, что все события до этой минуты доступны. В порцию входит одна новая запись.", "[00:00, 00:15)", "Отбор по времени", "Оплата 1068", "1 событие"], ["Копия пополняется", "К пяти строкам журнала прибавилась шестая. Старую запись о создании заказа сохраняем.", "5 событий", "Добавить оплату", "6 событий", "2 у 1068"], ["Статусы получают номера", "Время оплаты позже времени создания. При обратной сортировке оплата стоит первой.", "2 события 1068", "По времени убыв.", "paid перед created", "Номер 1"], ["Остаётся строка на заказ", "Все три последние записи говорят об оплате. Датой продажи в сводке остаётся день создания.", "6 событий", "Оставить первые", "3 заказа за 8 марта", "3 оплаты"], ["Проверяется итог", "К двум прежним суммам прибавляется ровно один чек. Сверяем число заказов и сумму перед публикацией.", "4 900 ₽", "Плюс 4 460 ₽", "8 марта · 9 360 ₽", "До 00:15"], ["Появляется новая версия", "В 00:17 читатель открывает готовый итог. Кассе не нужно отвечать на этот запрос.", "Экран · 00:17", "Чтение витрины", "3 оплаты из 3", "9 360 ₽"]];
  const experiment = ["Как часто обращаться к магазину", "Выберите число открытий за час и шаг поставки. Оцените число запросов к кассе и наибольший возраст сводки перед обновлением. На подготовку уходит две минуты. Открытия распределены равномерно.", ["За час", "Чтений витрины", "Выгрузок"], [["15 минут · 20 раз", [["За 15 мин", "5", "1"], ["За час", "20", "4"]], "Возраст до 17 минут", "За час проходит четыре поставки. Все двадцать обращений к итогу обслуживает хранилище."], ["5 минут · 20 раз", [["За 15 мин", "5", "3"], ["За час", "20", "12"]], "Возраст до 7 минут", "Выигрываем десять минут ценой восьми дополнительных выгрузок за час."], ["30 минут · 60 раз", [["За 30 мин", "30", "1"], ["За час", "60", "2"]], "Возраст до 32 минут", "Даже при шестидесяти открытиях к источнику идут две выгрузки. Уложиться в требование 20 минут не получится."], ["15 минут · 60 раз", [["За 15 мин", "15", "1"], ["За час", "60", "4"]], "Возраст до 17 минут", "Троекратный рост числа открытий по сравнению с первым вариантом не изменил число выгрузок."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "6.1";
  const parts = [{"n": "01", "name": "Касса", "s": [0, 1]}, {"n": "02", "name": "Загрузка", "s": [2, 3]}, {"n": "03", "name": "Сводка", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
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
 title: "Какой срез увидит руководитель",
 hint: "Найдите первую минуту, когда в сводке есть 1068. Проверьте, что изменит пропуск первой выгрузки после полуночи.",
 controls: [
  ["read","Время чтения после полуночи",12,4,60,1,"мин"],
  ["step","Шаг выгрузки","15",[["5","5 мин"],["10","10 мин"],["15","15 мин"],["30","30 мин"]]],
  ["wait","Подготовка порции",2,1,4,1,"мин"],
  ["views","Открытий сводки за час",20,5,100,5],
  ["skip","Пропустить первую выгрузку после полуночи",false]
 ],
 render(v,u){
  const step=Number(v.step), time=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
  const cuts=Array.from({length:1+120/step},(_,i)=>i*step).filter(m=>!v.skip||m!==step);
  const current=cuts.filter(m=>m+v.wait<=v.read).at(-1);
  const next=cuts.find(m=>m>current), visible=cuts.find(m=>m*60>599)+v.wait;
  const age=v.read-current, amount=current*60>599?9360:4900, calls=60/step-Number(v.skip);
  return {result:time(v.read)+" · "+u.num(amount)+" ₽ · возраст "+age+" мин",
   tone:age>20?"bad":amount===4900?"warn":"ok",
   why:"Оплата в 00:09:59 войдёт в срез до "+time(visible-v.wait)+". Его можно читать с "+time(visible)+". "+(age>20?"Предел в 20 минут превышен.":"На момент чтения возраст в пределах 20 минут."),
   view:u.line([[time(current),"Граница последней готовой порции","blue"],[time(current+v.wait),"Сводка доступна","teal"],[time(v.read),"Чтение отчёта","gold"],[time(next+v.wait),"Следующий выпуск","muted"]])+
        u.stats([["Выгрузок с 00:00 до 01:00",calls],["Чтений витрины за час",v.views]])};
 },
 tests:[[{},"4900 ₽ · возраст 12"],[{read:17},"9360 ₽ · возраст 2"],[{read:16,step:"10"},"9360 ₽ · возраст 6"],[{read:31,skip:true},"4900 ₽ · возраст 31"],[{read:32,skip:true},"9360 ₽ · возраст 2"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в 00:12 на экране 4 900 ₽?", "opts": [["Оплата удалила событие создания"], ["Готов срез только до полуночи", 1], ["Заказ относится к 9 марта"]], "why": "Срез ещё не содержит оплату. Обе записи хранятся в журнале, а день заказа определяется созданием."},
    q2: {"sec": "method", "q": "Что проверить, если в raw видна оплата, а в stage первой стоит запись о создании?", "opts": [["Сортировку и границу", 1], ["Число открытий отчёта"], ["Цену товара"]], "why": "Выбор статуса зависит от времени. Частота чтения и стоимость на ранжирование не влияют."},
    q3: {"sec": "code", "q": "Какие события получат номер один?", "opts": [["Самые ранние за день"], ["Самое позднее по магазину"], ["Самые поздние по каждому заказу", 1]], "why": "PARTITION BY начинает счёт заново для каждого номера. DESC ставит позднюю запись первой.", "code": "row_number() over (partition by id order by ts desc)", "lang": "python"},
    q4: {"sec": "method", "q": "Насколько стар срез до 00:15 при чтении в 00:25?", "opts": [["8 минут"], ["10 минут", 1], ["25 минут"]], "why": "Возраст отсчитывается от границы охвата. Восемь минут прошло с публикации, 25 — с полуночи."},
    q5: {"sec": "method", "q": "Что доказывает пустая порция без отметки о полноте?", "opts": [["Новых событий точно не было"], ["Сайт недоступен"], ["Инженер получил ноль строк", 1]], "why": "Одно наблюдение совместимо и с тихим периодом, и с ошибкой выгрузки. Нужен независимый признак готовности."}
  };
  window.PAGE = {
    id:"de-6-1", short:"DE-06", title:"От рабочей базы к витрине", where:"модуль «Дата инженерия», тема 06 «Хранилище и история заказов», страница 6.1",
    aiData:"Откройте журнал в начале 9 марта. До полуночи за 8 марта оплачены ваза на 2 040 ₽ и лампа на 2 860 ₽. Заказ 1068 на 4 460 ₽ создан в 23:38:59. Покупатель подтвердил оплату в 00:09:59. Все часы показывают местное время. Статус определяем по последней записи строго до границы среза, как в первой главе.",
    scene: {parts, mount, info:"От кассы к витрине", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"При оплате заказа 1068 сайт записал в журнал одну строку. Отчёт о продажах за квартал читает тысячи таких строк и выбирает последнее событие для каждого заказа. Если двадцать руководителей откроют один отчёт, зачем двадцать раз запрашивать всю историю у кассы?"},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "select day, cut, total\nfrom mart.daily as d\nwhere cut = (\n  select max(s.cut)\n  from mart.daily as s\n  where s.day = d.day\n)"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nattach ':memory:' as raw;\nattach ':memory:' as mart;\ncreate table raw.orders(id integer primary key, day text, amount int);\ninsert into raw.orders values\n (1082,'2026-03-08',2040),(1017,'2026-03-08',2860),(1068,'2026-03-08',4460);\ncreate table raw.events(id int, ts text, status text);\ninsert into raw.events values\n (1082,'2026-03-08 10:25:42','created'),(1082,'2026-03-08 10:52:42','paid'),\n (1017,'2026-03-08 16:54:49','created'),(1017,'2026-03-08 16:57:49','paid'),\n (1068,'2026-03-08 23:38:59','created'),(1068,'2026-03-09 00:09:59','paid');\ncreate temp table bounds(cut text);\ncreate temp view stage as\n select *, row_number() over (partition by id order by ts desc) as pos\n from raw.events cross join bounds where ts < cut;\ncreate table mart.daily(day text, cut text, paid int, total int,\n primary key(day, cut));\n\"\"\")\nfor time in (\"00:00:00\", \"00:15:00\"):\n    db.execute(\"delete from bounds\")\n    db.execute(\"insert into bounds values (?)\", (\"2026-03-09 \" + time,))\n    db.execute(\"\"\"\n        insert into mart.daily\n        select day, cut, count(*), sum(amount)\n        from raw.orders join stage using(id)\n        where pos = 1 and status = 'paid' group by day, cut\n    \"\"\")\nrows = list(db.execute(\"select * from mart.daily order by cut\"))\nfor row in rows:\n    print(*row)\nassert [r[2:] for r in rows] == [(2, 4900), (3, 9360)]", "out": "2026-03-08 2026-03-09 00:00:00 2 4900\n2026-03-08 2026-03-09 00:15:00 3 9360"}}, glossary:{"word1": {"t": "Хранилище данных", "en": "Data warehouse", "d": "Система, в которой собирают и подготавливают данные для аналитики."}, "word2": {"t": "Операционная база", "en": "Operational database", "d": "База приложения, в которой оно фиксирует текущие операции."}, "word3": {"t": "Представление", "en": "View", "d": "Именованный запрос, к которому можно обращаться как к таблице."}, "word4": {"t": "Граница охвата", "en": "Coverage boundary", "d": "Момент, до которого поставщик подтверждает полноту событий."}, "word5": {"t": "Схема", "en": "Schema", "d": "Пространство имён для объектов базы."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["layers.sql", "Схемы и расчёт для отдельной базы PostgreSQL 17"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-6-1-warehouse-layers.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «От рабочей базы к витрине». Задание — Поставка за 00:15 сорвалась. В 00:24 аналитик читает прежнюю версию. Определите её возраст, ближайший срок восстановления при штатном расписании и сумму после него. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как часто обращаться к магазину». Сравни условия «15 минут · 20 раз» и «15 минут · 60 раз». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «От рабочей базы к витрине» есть раздел «Число запросов ещё не говорит о нагрузке». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
