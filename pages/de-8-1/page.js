(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["План на утро", "Календарь магазина требует вчерашний день. Время готовности задания по расписанию приходится на шесть утра.", "Минск", "9 марта, 06:00", "Расчёт за 8 марта", "1 день"], ["Интервал расписания", "Явно выбранный тип расписания берёт промежуток между двумя утренними отметками. Это ещё не фильтр заказов.", "8 марта, 06:00", "До 9 марта, 06:00", "Интервал Airflow", "24 часа"], ["Очередь", "После окончания интервала планировщик может назначить работу. Свободный исполнитель появляется позднее.", "06:00", "Ожидание 2 ч 40 мин", "08:40", "Тот же запуск"], ["Граница справа", "Получаем конец интервала и переводим в местное время. Находим начало этого календарного дня.", "9 марта, 06:00", "Начало дня", "9 марта, 00:00", "Исключаем"], ["Граница слева", "Вычитаем календарный день. На этом шаге получаем первую секунду воскресенья.", "9 марта, 00:00", "Минус один день", "8 марта, 00:00", "Включаем"], ["Выборка", "В промежутке находятся три воскресных заказа. Последний создан перед полуночью.", "4 записи", "Фильтр по созданию", "1082, 1017, 1068", "3 заказа"], ["Проверка стыка", "Запись 2000 совпала с правой границей. Её заберёт следующий календарный день.", "2000 · 00:00", "Строго до конца", "9 марта", "Вне выборки"], ["Повтор в апреле", "Повторяем ту же работу с прежним интервалом. Календарь компьютера не участвует в определении даты.", "Старый запуск", "Прежние границы", "8 марта", "Те же 3 номера"]];
  const experiment = ["Когда попадёт заказ 2000", "Сравните четыре способа получить промежуток. Все границы в таблице переведены в местное время магазина.", ["Граница", "Местное время", "Заказ 2000"], [["День по Минску", [["Начало", "8 марта 00:00", "—"], ["Конец", "9 марта 00:00", "Исключён"]], "3 заказа", "Перенос фактического старта с 06:00 на 08:40 на эту пару границ не влияет."], ["Интервал между запусками", [["Начало", "8 марта 06:00", "—"], ["Конец", "9 марта 06:00", "Включён"]], "4 заказа", "В примере ни одного раннего заказа воскресенья нет. Ошибка проявилась на полуночи понедельника."], ["День по UTC", [["Начало", "8 марта 03:00", "—"], ["Конец", "9 марта 03:00", "Включён"]], "4 заказа", "Полночь UTC наступает в три часа по местному времени. Контрольная строка попала внутрь."], ["Срабатывание в 06:00", [["Начало", "9 марта 06:00", "—"], ["Конец", "9 марта 06:00", "Исключён"]], "0 при равных границах", "Если режим вернул одну метку и вы сделали её обеими границами фильтра, интервал пуст. Сначала вычислите нужный день."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "8.1";
  const parts = [{"n": "01", "name": "Расписание", "s": [0, 1]}, {"n": "02", "name": "Интервал", "s": [2, 3]}, {"n": "03", "name": "Выполнение", "s": [4, 5]}, {"n": "04", "name": "Повтор", "s": [6, 7]}];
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
 title:"Какой день получит исполнитель",
 hint:"Перенесите запуск на 11:00 и сравните номера у двух фильтров. Сможет ли запоздалая попытка выбрать следующий день?",
 controls:[
  ["mode","Что считать границами","day",[["day","День магазина"],["interval","Между запусками"],["utc","День UTC"],["now","Вчера у исполнителя"],["point","Один момент"]]],
  ["hour","Конец интервала 9 марта по Минску",6,0,23,1,"ч"],
  ["delay","Задержка начала работы",0,0,30,1,"ч"]
 ],
 render(v,u){
  const day=86400,slot=day+3600*v.hour,actual=slot+3600*v.delay;
  const floor=(t,offset=0)=>Math.floor((t-offset)/day)*day+offset;
  const right={day:floor(slot),utc:floor(slot,10800),interval:slot,now:floor(actual),point:slot}[v.mode];
  const left=right-(v.mode==="point"?0:day);
  const fmt=t=>String(8+Math.floor(t/day))+" мар. "+String(Math.floor((t%day+day)%day/3600)).padStart(2,"0")+":00";
  const rows=[[1082,37542],[1017,60889],[1068,85139],[2000,86400]];
  const selected=rows.filter(r=>r[1]>=left&&r[1]<right).map(r=>r[0]);
  const missing=rows.slice(0,3).filter(r=>!selected.includes(r[0])).length;
  const extra=Number(selected.includes(2000));
  return {result:"Получено "+selected.length+" из 4 · потерь "+missing+" · лишних "+extra,
   tone:missing+extra?"bad":"ok",
   why:(v.mode==="point"?"Равные границы не оставляют ни одной секунды для отбора.":v.mode==="utc"?"Полночь UTC наступает в 03:00 по Минску.":v.mode==="now"?"Границы зависят от даты фактической попытки.":v.mode==="interval"?"Начало суток сдвинуто к часу запуска.":"Календарные границы привязаны к плановому концу интервала.")+" Все отметки на схеме даны по Минску. Зелёные номера вошли верно, красные потеряны или лишние.",
   view:u.stats([["План",fmt(slot)],["Исполнение",fmt(actual)]])+
    u.line([["Включая",fmt(left),"blue"],["Строго до",fmt(right),"gold"]])+
    u.strip(rows.map(([id,t])=>[id,selected.includes(id)!==(id!==2000)?"red":id===2000?"muted":"teal",selected.includes(id)?"Выбран":"Пропущен"]))+
    u.code("В выборке "+(selected.join(", ")||"нет заказов"))};
 },
 tests:[[{},"3 из 4 · потерь 0 · лишних 0"],[{mode:"interval",hour:11},"3 из 4 · потерь 1 · лишних 1"],[{mode:"utc"},"4 из 4"],[{mode:"now",delay:18},"1 из 4 · потерь 3"],[{mode:"point"},"0 из 4"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене задержка до 08:40 не сдвинула день?", "opts": [["Время округлили до ближайшего часа"], ["Границы получены из интервала запуска", 1], ["Все задания исполняются строго по графику"]], "why": "Исполнитель начал позднее. Интервал назначен по расписанию и не зависит от фактической попытки."},
    q2: {"sec": "code", "q": "Какая дата получится после этого преобразования конца в 06:00 9 марта?", "opts": [["8 марта 06:00"], ["9 марта 03:00"], ["9 марта 00:00 по Минску", 1]], "why": "Сначала выбирается пояс магазина, затем начало местного дня. Вычитание дня выполняется отдельно.", "code": "interval_end.in_timezone(\"Europe/Minsk\").start_of(\"day\")", "lang": "python"},
    q3: {"sec": "method", "q": "Куда попадёт 2000 при календарном фильтре?", "opts": [["В 9 марта", 1], ["В оба дня"], ["Ни в один день"]], "why": "Правая граница исключается, левая соседнего дня включается. Поэтому номер попадёт ровно в одну выборку."},
    q4: {"sec": "method", "q": "Что покажет предыдущий день от времени компьютера при повторе 15 апреля?", "opts": [["8 марта"], ["14 апреля", 1], ["9 марта"]], "why": "Компьютер знает день попытки, а период заказа нужно получить из параметров запуска."},
    q5: {"sec": "method", "q": "Что доказывает успешный импорт DAG?", "opts": [["Касса прислала все файлы"], ["Задачи выполнились в срок"], ["Код описания удалось прочитать", 1]], "why": "Отдельно проверяются интервалы, выполнение задач и поставка источника. Импорт сам по себе их не проверяет."}
  };
  window.PAGE = {
    id:"de-8-1", short:"DE-08", title:"Какой день обрабатывает задача", where:"модуль «Дата инженерия», тема 08 «Оркестрация в Airflow», страница 8.1",
    aiData:"Три заказа 8 марта созданы в 10:25:42, 16:54:49 и 23:38:59. Добавим контрольную строку 2000 ровно в 00:00:00 следующего дня. Часы магазина работают по Минску. В эти даты местное время на три часа опережает всемирное координированное время UTC.",
    scene: {parts, mount, info:"Календарный день в Airflow", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В шесть утра 9 марта закончились очередные сутки с прошлого запуска в шесть утра. Вчерашний календарный день при этом закончился шесть часов назад. Если взять интервал между утренними запусками, первые шесть часов воскресенья пропадут. Зато появятся первые шесть часов понедельника."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "end = interval_end.in_timezone(\"Europe/Minsk\").start_of(\"day\")\nstart = end.subtract(days=1)"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "where created_at >= :start_at and created_at < :end_at"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from datetime import datetime, timedelta, timezone\n\nlocal = timezone(timedelta(hours=3))\norders = {\n    1082: \"2026-03-08 10:25:42\", 1017: \"2026-03-08 16:54:49\",\n    1068: \"2026-03-08 23:38:59\", 2000: \"2026-03-09 00:00:00\",\n}\ntimes = {i: datetime.fromisoformat(t).replace(tzinfo=local)\n         for i, t in orders.items()}\nscheduled = datetime(2026, 3, 9, 6, tzinfo=local)\nmidnight = scheduled.replace(hour=0)\nutc_end = scheduled.astimezone(timezone.utc).replace(hour=0)\n\ndef select(end):\n    start = end - timedelta(days=1)\n    keys = [i for i, t in times.items() if start <= t < end]\n    print(start.astimezone(local), end.astimezone(local), keys)\n    return keys\n\nassert select(midnight) == [1082, 1017, 1068]\nassert select(scheduled) == select(utc_end) == [1082, 1017, 1068, 2000]", "out": "2026-03-08 00:00:00+03:00 2026-03-09 00:00:00+03:00 [1082, 1017, 1068]\n2026-03-08 06:00:00+03:00 2026-03-09 06:00:00+03:00 [1082, 1017, 1068, 2000]\n2026-03-08 03:00:00+03:00 2026-03-09 03:00:00+03:00 [1082, 1017, 1068, 2000]"}}, glossary:{"word1": {"t": "Планировщик", "en": "Scheduler", "d": "Компонент, который определяет готовые к запуску работы с учётом расписания и зависимостей."}, "word2": {"t": "Интервал данных", "en": "Data interval", "d": "Промежуток времени, назначенный конкретному запуску расписанием."}, "word3": {"t": "Логическая дата", "en": "Logical date", "d": "Метка запуска, которая в рассматриваемом расписании совпадает с началом интервала."}, "word4": {"t": "Исполнитель", "en": "Worker", "d": "Процесс, выполняющий назначенную задачу."}, "word5": {"t": "Контекст", "en": "Context", "d": "Параметры и сведения о текущем выполнении, доступные коду задачи."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["calendar_dag.py", "Граф TaskFlow с явным расписанием Airflow 3.1.5"], ["check_dag.py", "Проверка зависимостей, фактического интервала и отбора"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-8-1-airflow-calendar.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Какой день обрабатывает задача». Задание — Добавьте заказ 1999 от 8 марта 02:30 по Минску. Сколько заказов останется при календарном фильтре и при прямом использовании интервала с шести до шести? Проверьте номера, даже если количества совпали. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Когда попадёт заказ 2000». Сравни условия «День по Минску» и «Срабатывание в 06:00». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Какой день обрабатывает задача» есть раздел «Когда формулу нужно заменить». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
