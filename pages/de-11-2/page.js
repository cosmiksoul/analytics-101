(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Исходный журнал", "Номера заказов повторяются в разные моменты. У заказа 1017 к оплате добавилась отмена.", "3 заказа", "2 + 3 + 2 статуса", "7 записей", "1 тема"], ["Ключ заказа", "Публикуем по номеру заказа. Порядок разделов зададим остатком от деления на два.", "1082, 1017, 1068", "Остаток от деления", "0, 1, 0", "2 раздела"], ["Чётные номера", "Создание и оплата заказа 1082 идут первыми. Две записи по заказу 1068 продолжают тот же журнал.", "Раздел 0", "Смещения 0–3", "1082, 1082, 1068, 1068", "Конец 4"], ["Нечётный номер", "Второй журнал хранит все изменения заказа 1017. Отмена имеет номер 2 внутри раздела.", "Раздел 1", "Создан, оплачен, отменён", "Смещения 0–2", "Конец 3"], ["Группа продаж", "Два участника поделили разделы. Третий не получит отдельного назначения при таком числе разделов.", "sales", "Разделы 0 и 1", "4 и 3 записи", "2 заняты"], ["Группа сверки", "У этой группы свои позиции. Потребитель сверки может начать с начала обоих журналов.", "audit", "Позиции 0 и 0", "4 + 3", "7 впереди"], ["Прогресс витрины", "Витрина сохранила две позиции. Вычтем их из соответствующих концов журналов.", "Позиции 2 и 1", "4 − 2, 3 − 1", "2 + 2", "4 впереди"], ["Отмена в очереди", "Для заказа 1017 обработано только создание. Сначала витрина получит оплату и следом увидит отмену.", "Раздел 1", "Смещения 1 и 2", "paid, cancelled", "2 записи"]];
  const experiment = ["Кому достались записи", "Измените число работников и ключ. Пустое назначение и назначение на пустой раздел дают одинаковую нагрузку, но причины у них разные.", ["Участник", "Раздел", "Записей"], [["Заказ, двое", [["А", "0", "4"], ["Б", "1", "3"]], "Два активных", "У каждого заказа собственная последовательность сохраняется в одном разделе."], ["Заказ, трое", [["А", "0", "4"], ["Б", "1", "3"], ["В", "Нет", "0"]], "Один без раздела", "На два раздела назначить трёх одновременно читающих участников одной группы нельзя."], ["Три раздела", [["А", "0", "5"], ["Б", "1", "0"], ["В", "2", "2"]], "Пустой раздел 1", "При новом распределении с самого начала два номера делятся на три. Никто не даёт остаток один."], ["Один магазин", [["А", "0", "7"], ["Б", "1", "0"]], "Все семь у А", "Когда ключ един для всех продаж, разделение темы не помогает распределить их."], ["По очереди", [["А", "0", "4"], ["Б", "1", "3"]], "Порядок под угрозой", "Числа такие же, как при ключе заказа. Но создание заказа 1082 идёт участнику А, а оплата участнику Б."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "11.2";
  const parts = [{"n": "01", "name": "События", "s": [0, 1]}, {"n": "02", "name": "Разделы", "s": [2, 3]}, {"n": "03", "name": "Группы", "s": [4, 5]}, {"n": "04", "name": "Позиции", "s": [6, 7]}];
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
  title:'Кому достались статусы заказа',
  hint:'При двух разделах сравните номер заказа и чередование. Найдите все заказы, чьи статусы теперь могут обгонять друг друга.',
  controls:[
    ['key','Правило записи','id',[['id','Номер заказа'],['seq','По очереди'],['store','Один магазин']]],
    ['p','Разделов в новой теме',2,1,4,1],
    ['c','Участников группы',2,1,5,1],
    ['n','Опубликовать сообщений',7,1,7,1],
    ['saved','Подтвердить в каждом разделе до',1,0,7,1,'шт.']
  ],
  render(v,u){
    const feed=[[1082,'С'],[1082,'О'],[1017,'С'],[1017,'О'],[1068,'С'],[1068,'О'],[1017,'Х']].slice(0,v.n);
    const logs=Array.from({length:v.p},()=>[]), load=Array(v.c).fill(0), groups=new Map();
    feed.forEach(([id,label],i)=>{
      const p=(v.key==='id'?id:v.key==='seq'?i:0)%v.p;
      logs[p].push(id+'·'+label);
      if(!groups.has(id))groups.set(id,new Set());
      groups.get(id).add(p);
      load[p%v.c]++;
    });
    const split=Array.from(groups.keys()).filter(id=>groups.get(id).size>1);
    const left=logs.reduce((n,row)=>n+Math.max(0,row.length-v.saved),0);
    const timeline=logs.map((row,p)=>['№ '+p+' → '+String.fromCharCode(1040+p%v.c),(row.join(' → ')||'Пустой журнал')+' · позиция '+Math.min(row.length,v.saved),row.length?'blue':'muted']);
    return {
      result:'Заказов в разных разделах '+split.length+' · осталось записей '+left,
      why:(split.length?'Проверить порядок по номерам '+split.join(', ')+'. ':'Все поступившие статусы каждого заказа попали вместе. ')+
        'Без записей осталось участников '+load.filter(x=>!x).length+'. Другая группа с начала увидит все '+v.n+'.',
      view:u.line(timeline)+u.code('С — создание · О — оплата · Х — отмена')+
        u.bars(load.map((x,i)=>['Участник '+String.fromCharCode(1040+i),x,x?'teal':'muted']),v.n),
      tone:split.length?'bad':load.includes(0)?'warn':'ok'
    };
  },
  tests:[[{},'разделах 0 · осталось записей 5'],[{key:'seq'},'разделах 3 · осталось записей 5'],[{p:3,c:3},'осталось записей 5'],[{key:'store',saved:2},'осталось записей 5'],[{p:4,c:3,saved:7},'осталось записей 0']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Найдите отмену 1017 на схеме из анимации. В каком разделе и с каким смещением она записана?", "opts": [["Раздел 0, смещение 2"], ["Раздел 1, смещение 2", 1], ["Раздел 1, смещение 3"]], "why": "У нечётного номера раздел 1. Третья запись получила смещение 2 при нумерации с нуля."},
    q2: {"sec": "code", "q": "Что вычисляет выражение в программе?", "opts": [["Смещение записи в журнале"], ["Номер группы"], ["Номер раздела", 1]], "why": "Остаток от деления попадает в диапазон от нуля до числа разделов без правой границы.", "code": "key(seq, order) % partitions", "lang": "python"},
    q3: {"sec": "method", "q": "У группы одна подтверждённая позиция 2 при конце раздела 4. Какие записи остались в нашем примере?", "opts": [["2 и 3", 1], ["3 и 4"], ["Только 3"]], "why": "Позиция 2 обозначает следующую запись. Сам конец 4 пока за последней записью."},
    q4: {"sec": "method", "q": "Что получит вторая группа с начала доступного журнала?", "opts": [["Только остаток после первой группы"], ["Все семь записей", 1], ["Только отмены"]], "why": "У каждой группы свои позиции. Первая группа не расходует записи за вторую."},
    q5: {"sec": "method", "q": "Почему равная нагрузка не доказывает сохранность порядка?", "opts": [["Все ключи автоматически исчезают"], ["Каждое сообщение идёт двум работникам"], ["Статусы заказа могут уйти в разные разделы", 1]], "why": "Чередование даёт четыре и три сообщения, но оно разносит соседние изменения одного заказа по разным процессам."}
  };
  window.PAGE = {
    id:"de-11-2", short:"DE-11", title:"Порядок событий в Kafka", where:"модуль «Дата инженерия», тема 11 «События и потоковая обработка», страница 11.2",
    aiData:"Вернёмся к журналу магазина. 8 марта первыми пришли создание и оплата заказа 1082. Затем магазин создал и получил оплату за заказ 1017. Перед полуночью появился заказ 1068, оплатили его 9 марта. Днём 11 марта заказ 1017 отменили. Публикуем события именно в таком порядке из одной программы.",
    scene: {parts, mount, info:"Порядок в Kafka", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"У заказа 1017 три изменения. Сначала его создали, затем оплатили, а через три дня отменили. Если один процесс задержится с оплатой, а другой уже обработает отмену, простой алгоритм «оставить последнее полученное сообщение» может вернуть заказ в оплаченные."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "events = [\n    (1082, \"created\"), (1082, \"paid\"),\n    (1017, \"created\"), (1017, \"paid\"),\n    (1068, \"created\"), (1068, \"paid\"), (1017, \"cancelled\"),\n]\n\n\ndef distribute(partitions, consumers, key):\n    logs = [[] for _ in range(partitions)]\n    load = [0] * consumers\n    for seq, (order, state) in enumerate(events):\n        p = key(seq, order) % partitions\n        logs[p].append((order, state))\n        load[p % consumers] += 1\n    return logs, load\n\n\nif __name__ == \"__main__\":\n    by_id = lambda seq, order: order\n    logs, load = distribute(2, 2, by_id)\n    for p, log in enumerate(logs):\n        print(p, [f\"{k}:{s}\" for k, s in log])\n    for group, offsets in [(\"sales\", [2, 1]), (\"audit\", [0, 0])]:\n        lag = [len(log) - pos for log, pos in zip(logs, offsets)]\n        print(group, lag, \"всего\", sum(lag))\n    for p, c, key in [(2, 3, by_id), (3, 3, by_id),\n                      (2, 2, lambda seq, order: 0),\n                      (2, 2, lambda seq, order: seq)]:\n        print(p, c, distribute(p, c, key)[1])\n    assert load == [4, 3]\n    assert [s for k, s in logs[1]] == [\"created\", \"paid\", \"cancelled\"]\n    assert distribute(3, 3, by_id)[1] == [5, 0, 2]", "out": "0 ['1082:created', '1082:paid', '1068:created', '1068:paid']\n1 ['1017:created', '1017:paid', '1017:cancelled']\nsales [2, 2] всего 4\naudit [4, 3] всего 7\n2 3 [4, 3, 0]\n3 3 [5, 0, 2]\n2 2 [7, 0]\n2 2 [4, 3]"}}, glossary:{"word1": {"t": "Тема", "en": "Topic", "d": "Именованный журнал событий, разделённый на один или несколько разделов."}, "word2": {"t": "Раздел", "en": "Partition", "d": "Одна упорядоченная последовательность записей внутри темы."}, "word3": {"t": "Брокер", "en": "Broker", "d": "Сервер Kafka, который хранит данные и отвечает на запросы клиентов."}, "word4": {"t": "Смещение", "en": "Offset", "d": "Позиционный номер записи в одном разделе."}, "word5": {"t": "Потребитель", "en": "Consumer", "d": "Программа, получающая сообщения."}, "word6": {"t": "Отставание группы", "en": "Consumer lag", "d": "Разница между концом журнала и сохранённой позицией группы."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["broker.py", "Отправка событий с ключом заказа в новую локальную тему и чтение двумя независимыми группами."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-11-2-kafka-order.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Порядок событий в Kafka». Задание — Пусть витрина завершила обработку заказа 1068 и оплаты заказа 1017. Отмену ещё не записали. Какие позиции нужно сохранить после последовательной обработки? Что останется группе сверки, если она ещё не начала читать? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кому достались записи». Сравни условия «Заказ, двое» и «По очереди». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Порядок событий в Kafka» есть раздел «Что не гарантирует один ключ». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
