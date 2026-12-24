(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Первая продажа", "До полуночи три минуты. Воскресное окно пока открыто.", "A в 23:57", "Оценка −3 − 2", "Знак −5", "400 ₽"], ["Новые сутки", "Покупка B относится к понедельнику. Её время меняет оценку прогресса.", "B в 00:04", "Оценка 4 − 2", "Знак +2", "За понедельник 300 ₽"], ["Первая публикация", "Оценка уже прошла полночь. Воскресенье пока включает только A.", "Граница 0", "+2 ≥ 0", "Сводка готова", "400 ₽"], ["Касса снова в сети", "C приходит позже B, но на чеке стоит воскресная дата. Для суммы нужно проверить возможность исправления.", "Продажа 23:59", "Получение 00:07", "Воскресенье", "Задержка 8 мин"], ["Без ожидания", "Срок истёк при достижении нуля. Запишем идентификатор C в список для сверки.", "Знак +2", "+2 ≥ 0", "Чек C в late", "400 ₽"], ["Три минуты на правку", "Во втором опыте окончательная граница стоит на +3. Оценка ещё не достигла её.", "Знак +2", "+2 < +3", "400 + 150", "550 ₽"], ["Сбой до подтверждения", "Строка в базе уже есть. После остановки обработчик вернётся к прежней позиции.", "Запись C", "Сбой после фиксации", "Позиция 2", "Ещё одно чтение"], ["Та же операция", "У повторной записи тот же ключ C. Вторая вставка пропущена.", "Повтор C", "Конфликт ключа", "1 строка с C", "550 ₽"]];
  const experiment = ["Почему две суммы одинаковы", "Выберите срок и место остановки. Сначала предскажите сумму, затем проверьте список опозданий и число чтений.", ["Показатель", "Факт", "Эталон"], [["Без ожидания", [["Воскресенье", "400 ₽", "550 ₽"], ["Чтений", "3", "3"], ["В late", "1", "0"]], "Недостача 150 ₽", "Чек C опоздал по принятому правилу. Его можно найти в списке сверки."], ["Три минуты", [["Воскресенье", "550 ₽", "550 ₽"], ["Чтений", "3", "3"], ["В late", "0", "0"]], "Сумма совпала", "При водяном знаке +2 срок +3 ещё не наступил. Все операции обработаны один раз."], ["Сбой после записи", [["Воскресенье", "550 ₽", "550 ₽"], ["Чтений", "4", "3"], ["В late", "0", "0"]], "Повтор без прибавки", "Позиция осталась на C, но её идентификатор уже есть в базе. Четвёртое чтение не увеличило сумму."], ["Сбой после подтверждения", [["Воскресенье", "400 ₽", "550 ₽"], ["Чтений", "3", "3"], ["В late", "0", "0"]], "Чек пропущен", "Позиция указывает за конец входа. В базе и списке сверки C нет."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "11.3";
  const parts = [{"n": "01", "name": "Два дня", "s": [0, 1]}, {"n": "02", "name": "Граница", "s": [2, 3]}, {"n": "03", "name": "Опоздание", "s": [4, 5]}, {"n": "04", "name": "Повтор", "s": [6, 7]}];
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
  title:'Успеет ли опоздавший чек в воскресенье',
  hint:'Оставьте срок три минуты. Сдвигайте покупку B до первого отказа в приёме C. Затем смоделируйте повтор записи.',
  controls:[
    ['b','Покупка B после полуночи',4,1,6,1,'мин'],
    ['grace','Допуск после границы',3,0,6,1,'мин'],
    ['crash','Остановка на C','none',[['none','Без сбоя'],['after','После записи'],['early','Подтвердили заранее']]],
    ['unique','Проверять номер чека при вставке',true]
  ],
  render(v,u){
    const mark=v.b-2, late=mark>=v.grace, lost=v.crash==='early', tries=v.crash==='after'?2:1;
    const count=lost||late?0:v.unique?1:tries, total=400+150*count;
    const label=mark<0?'Окно открыто':late?'Срок истёк':'Исправление разрешено';
    const sign=n=>n>0?'+'+n:String(n);
    const status=lost?'Позиция ушла за C до записи':late?'C поступил на сверку':count===2?'Две записи C':'Одна запись C';
    const log=[
      ['23:57','A · вклад 400 ₽','teal'],
      ['00:0'+v.b,'B · знак '+sign(mark)+' мин · '+label,'blue'],
      ['00:07',status,total===550?'teal':'red']
    ];
    if(tries===2)log.push(['Повтор C',late?'В основной итог не вошёл':v.unique?'Пропуск по ключу':'Ещё 150 ₽',count===2?'red':'gold']);
    return {
      result:'В базе за воскресенье '+total+' ₽ · чтений '+(2+tries),
      why:(lost?'Отказ до записи скрыл чек даже от сверки. ':late?'Оценка достигла предела '+sign(v.grace)+' мин. ':mark<0?'Публикации ещё не было. Чек меняет открытую сумму. ':'Чек принят до окончательного закрытия. ')+
        (total===550?'Сумма совпала с пакетной.':total>550?'Избыточная запись увеличила сумму на 150 ₽.':'До пакетной суммы не хватает 150 ₽.'),
      view:u.flow([['Время B',sign(v.b)+' мин'],['Знак',sign(mark)+' мин','blue'],['Предел',sign(v.grace)+' мин',late?'red':'teal']])+
        u.line(log)+u.stats([['Чеков C в сумме',count],['В сверке',!lost&&late?'C':'—'],['Эталон','550 ₽']]),
      tone:lost||count===2?'bad':late||mark<0?'warn':'ok'
    };
  },
  tests:[[{},'550 ₽ · чтений 3'],[{grace:2},'400 ₽'],[{b:1,grace:0},'550 ₽'],[{crash:'after'},'550 ₽ · чтений 4'],[{crash:'after',unique:false},'700 ₽'],[{crash:'early'},'400 ₽ · чтений 3']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему чек C в сцене относится к воскресенью?", "opts": [["Получен третьим"], ["Пробит до полуночи", 1], ["Его сумма меньше 300 ₽"]], "why": "Окно выбирают по времени покупки. Порядок получения и сумма его не меняют."},
    q2: {"sec": "code", "q": "Как изменится оценка после C при прежнем значении +2?", "opts": [["Останется +2", 1], ["Упадёт до −3"], ["Станет +5 по времени получения"]], "why": "Из −1 вычитаем 2 и сравниваем с прежней оценкой. Максимум равен +2.", "code": "watermark = max(watermark, t - 2)", "lang": "python"},
    q3: {"sec": "method", "q": "Когда чек C окончательно потеряется в этой модели?", "opts": [["После повторной вставки"], ["При ожидании трёх минут"], ["При подтверждении до записи и сбое", 1]], "why": "В новой позиции уже нет C, а в базе её ещё нет. При отказе из-за опоздания остаётся след в late."},
    q4: {"sec": "method", "q": "Что обеспечивает первичный ключ вместе с пропуском конфликта?", "opts": [["Один сетевой запрос"], ["Одну строку на идентификатор", 1], ["Одну отправку уведомления"]], "why": "Повторные запросы могут дойти до базы, но вторую строку не создадут. Внешний канал этим ограничением не охвачен."},
    q5: {"sec": "method", "q": "Что делать с исправлением суммы у существующего чека?", "opts": [["Различать версии и проверять содержимое", 1], ["Пропускать любые совпадения"], ["Признать все равные суммы дублями"]], "why": "Исправление отличается от повтора. По одной сумме нельзя даже установить, что чеки относятся к одной покупке."}
  };
  window.PAGE = {
    id:"de-11-3", short:"DE-11", title:"Окна, опоздания и повтор записи", where:"модуль «Дата инженерия», тема 11 «События и потоковая обработка», страница 11.3",
    aiData:"Условимся измерять время в целых минутах относительно полуночи. Воскресная продажа A на 400 ₽ произошла за три минуты до неё и пришла сразу. Продажу B на 300 ₽ касса провела в 00:04 понедельника, сообщение тоже пришло сразу. Продажу C на 150 ₽ совершили за минуту до полуночи, получили через семь минут после неё.",
    scene: {parts, mount, info:"Окна и опоздания", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Чек C пробили в 23:59 в воскресенье. В учётную систему он попал в понедельник в 00:07. Покупатель ушёл с товаром ещё в воскресенье. Если отнести чек ко дню получения сообщения, воскресная касса не сойдётся с деньгами за смену."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\n# Минуты от полуночи. Идентификатор, продажа, получение, сумма.\nevents = [(\"A\", -3, -3, 400), (\"B\", 4, 4, 300), (\"C\", -1, 7, 150)]\n\n\ndef run(grace, crash):\n    db = sqlite3.connect(\":memory:\")\n    db.execute(\"CREATE TABLE sales(id TEXT PRIMARY KEY, t INT, amount INT)\")\n    db.execute(\"CREATE TABLE late(id TEXT PRIMARY KEY)\")\n    pos = reads = 0\n    watermark = float(\"-inf\")\n    while pos < len(events):\n        key, t, arrival, amount = events[pos]\n        reads += 1\n        watermark = max(watermark, t - 2)\n        if key == \"C\" and crash == \"early\":\n            pos += 1  # Сбой сразу после преждевременного подтверждения.\n            continue\n        with db:\n            if t < 0 and watermark >= grace:\n                db.execute(\"INSERT INTO late VALUES (?) ON CONFLICT(id) DO NOTHING\",\n                           (key,))\n            else:\n                db.execute(\"\"\"INSERT INTO sales VALUES (?, ?, ?)\n                              ON CONFLICT(id) DO NOTHING\"\"\", (key, t, amount))\n        if key == \"C\" and crash == \"after\":\n            crash = None  # Восстановим позицию, не отменяя успешную запись.\n            continue\n        pos += 1\n    value = db.execute(\"SELECT sum(amount) FROM sales WHERE t < 0\").fetchone()[0]\n    late = db.execute(\"SELECT count(*) FROM late\").fetchone()[0]\n    db.close()\n    return value, reads, late\n\n\nbatch = sum(a for _, t, _, a in events if t < 0)\nprint(\"Пакетный итог\", batch)\nfor grace, crash in [(0, None), (3, None), (3, \"after\"), (3, \"early\")]:\n    print(grace, crash or \"без сбоя\", *run(grace, crash))\nassert run(3, \"after\") == (batch, 4, 0)\nassert run(0, None) == (400, 3, 1)\nassert run(3, \"early\") == (400, 3, 0)", "out": "Пакетный итог 550\n0 без сбоя 400 3 1\n3 без сбоя 550 3 0\n3 after 550 4 0\n3 early 400 3 0"}}, glossary:{"word1": {"t": "Время события", "en": "Event time", "d": "Момент, когда произошло действие в источнике."}, "word2": {"t": "Окно", "en": "Window", "d": "Промежуток времени для совместного расчёта по группе событий."}, "word3": {"t": "Водяной знак", "en": "Watermark", "d": "Оценка продвижения потока по времени событий."}, "word4": {"t": "Позиция", "en": "Offset", "d": "Место в журнале, с которого нужно возобновить чтение."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-11-3-late-events.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Окна, опоздания и повтор записи». Задание — Добавьте в конец программы проверку `run(2, None)`. Сравните её с трёхминутным допуском. Какая именно строка программы определяет исход на границе? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Почему две суммы одинаковы». Сравни условия «Без ожидания» и «Сбой после подтверждения». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Окна, опоздания и повтор записи» есть раздел «Что восстанавливается при повторе». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
