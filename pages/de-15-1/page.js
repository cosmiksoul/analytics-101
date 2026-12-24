(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Запрос аналитика", "К восьми утра нужен отчёт. Пока неизвестно, к какому дню привязать отмену.", "Заказ 1032", "Оплачен 6 марта", "Отменён 9 марта", "5 720 ₽"], ["Выбор дня", "Аналитик сравнивает судьбу заказов по моменту создания. Оставляем одну строку на день.", "Создан 6 марта", "Группировка", "6 марта", "Ключ day"], ["Первая граница", "В полночь перед девятым числом отмены ещё нет. Оплата входит в сумму.", "1032", "До 9 марта", "paid", "+5 720 ₽"], ["Первый эталон", "Складываем пять покупок из восьми. Три отмены уже известны.", "8 заказов", "5 оплаченных", "27 240 ₽", "Версия 09"], ["Отмена", "В 07:04:10 девятого числа статус меняется. Покупка остаётся в количестве созданных.", "Заказ 1032", "paid → cancelled", "−5 720 ₽", "Версия 10"], ["Второй эталон", "На начало десятого статус уже известен. Проверяем три поля одной строки.", "8 заказов", "4 оплаченных", "21 520 ₽", "6 марта"], ["Встречное изменение", "Оплата 1068 увеличила сумму другого дня. Разница по всему периоду стала меньше.", "−5 720 ₽", "+4 460 ₽", "−1 260 ₽", "Две причины"], ["Согласование", "Сохраняем разные версии для сравнения, общую дату среза и договор о задержке.", "Три дня", "Три среза", "9 строк эталона", "Есть приёмка"]];
  const experiment = ["Что меняется при переносе границы", "Сначала назовите заказы, которые повлияют на следующую версию. В ячейках показаны оплаченные заказы и сумма. Сравните шестое и восьмое.", ["День", "Оплачено", "Сумма"], [["9 марта", [["6 марта", "5", "27 240 ₽"], ["7 марта", "4", "16 980 ₽"], ["8 марта", "2", "4 900 ₽"]], "49 120 ₽", "На этот момент 1032 ещё оплачен, а 1068 ещё ждёт оплаты."], ["10 марта", [["6 марта", "4", "21 520 ₽"], ["7 марта", "4", "16 980 ₽"], ["8 марта", "3", "9 360 ₽"]], "47 860 ₽", "Две строки изменились по разным причинам. День 7 марта остался прежним."], ["12 марта", [["6 марта", "4", "21 520 ₽"], ["7 марта", "4", "16 980 ₽"], ["8 марта", "2", "6 500 ₽"]], "45 000 ₽", "Изменился статус 1017. Восьмое потеряло 2 860 ₽."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "15.1";
  const parts = [{"n": "01", "name": "Запрос", "s": [0, 1]}, {"n": "02", "name": "Правило", "s": [2, 3]}, {"n": "03", "name": "Эталон", "s": [4, 5]}, {"n": "04", "name": "Сдача", "s": [6, 7]}];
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
 title:'Какие заказы попадут в сумму',hint:'Определите день создания и границу среза. В таблице показан последний известный статус. Прочерк означает, что заказ не входит в сумму.',
 controls:[['day','Созданы в марте',6,[[6,'6 марта'],[7,'7 марта'],[8,'8 марта']]],['cut','Срез на начало',9,[[9,'9 марта'],[10,'10 марта'],[12,'12 марта']]],['rule','Условие','last',[['last','Последний статус paid'],['ever','Была оплата']]]],
 render(v,u){
 const src=[[1016,7,8460,[["created","07 14:13:06"],["paid","07 14:35:06"]]],[1017,8,2860,[["created","08 16:54:49"],["paid","08 16:57:49"],["cancelled","11 14:57:49"]]],[1032,6,5720,[["created","06 18:34:10"],["paid","06 19:04:10"],["cancelled","09 07:04:10"]]],[1037,6,690,[["created","06 12:38:46"],["paid","06 13:18:46"],["cancelled","06 15:18:46"]]],[1067,7,3790,[["created","07 13:52:21"],["paid","07 14:15:21"],["cancelled","08 00:15:21"]]],[1068,8,4460,[["created","08 23:38:59"],["paid","09 00:09:59"]]],[1071,6,7480,[["created","06 23:33:31"],["paid","06 23:56:31"]]],[1082,8,2040,[["created","08 10:25:42"],["paid","08 10:52:42"]]],[1153,6,8030,[["created","06 15:43:18"],["paid","06 16:15:18"]]],[1154,7,450,[["created","07 14:24:46"],["paid","07 14:43:46"]]],[1180,6,6900,[["created","06 20:59:47"],["paid","06 21:27:47"],["cancelled","07 08:27:47"]]],[1181,6,2500,[["created","06 18:44:11"],["paid","06 19:22:11"]]],[1188,7,3340,[["created","07 23:23:03"],["paid","07 23:41:03"]]],[1193,6,3510,[["created","06 13:35:38"],["paid","06 13:54:38"]]],[1197,6,4810,[["created","06 12:53:46"],["paid","06 13:02:46"],["cancelled","08 04:02:46"]]],[1202,7,4730,[["created","07 21:14:40"],["paid","07 21:39:40"]]]];
 const list=src.filter(x=>x[1]===v.day);
 const included=[],diff=[],rows=list.map(([id,day,sum,history])=>{
 const states=history.filter(([key,d])=>parseInt(d,10)<v.cut).map(r=>r[0]),last=states[states.length-1],ever=states.includes('paid'),yes=v.rule==='ever'?ever:last==='paid';
 if(ever&&last!=='paid')diff.push(sum);
 if(yes)included.push(sum);
 return [id,last,yes?u.num(sum)+' ₽':'—']});
 const add=a=>a.reduce((n,m)=>n+m,0),d=add(diff);
 return {view:u.table(['Номер','Статус','В сумме'],rows,rows.flatMap((r,i)=>r[2]!=='—'?[i]:[]))+u.bars([['По договору',add(included)-(v.rule==='ever'?d:0),'teal'],['Была оплата',add(included)+(v.rule==='ever'?0:d),'gold']]),
 result:'Вошло '+included.length+' из '+rows.length+' · '+u.num(add(included))+' ₽',
 why:d?'Разница между правилами — '+u.num(d)+' ₽. Столько приходится на заказы с оплатой и последующей отменой.':'Правила совпали. '+(included.length<rows.length?'Заказ со статусом created пока не прошёл оплату.':'Все эти заказы на границе среза остаются оплаченными.'),tone:d&&v.rule==='ever'?'warn':'ok'}
 },tests:[[{},'5 из 8 · 27 240 ₽'],[{rule:'ever'},'8 из 8 · 39 640 ₽'],[{cut:10},'4 из 8 · 21 520 ₽'],[{day:7},'4 из 5 · 16 980 ₽'],[{day:8},'2 из 3 · 4900 ₽'],[{day:8,cut:10},'3 из 3 · 9360 ₽'],[{day:8,cut:12},'2 из 3 · 6500 ₽']]};
  const questions = {
    q1: {"sec": "idea", "q": "Почему отмена в сцене меняет сумму за шестое?", "opts": [["Заказ создали шестого", 1], ["Девятое объявили выходным"], ["Прошло три дня"]], "why": "Договор привязывает покупку к дню создания."},
    q2: {"sec": "method", "q": "Как изменится orders после отмены 1032?", "opts": [["Станет семь"], ["Останется восемь", 1], ["Станет девять"]], "why": "Заказ по-прежнему существует. Изменится статус, число оплаченных и сумма."},
    q3: {"sec": "code", "q": "Входит ли событие в 00:00 на границе?", "opts": [["Всегда"], ["Только при оплате"], ["Нет", 1]], "why": "Условие строгое. Событие сможет повлиять на следующую версию.", "code": "x.changed_at < :cutoff", "lang": "python"},
    q4: {"sec": "method", "q": "Сколько контрольных строк нужно за три версии трёх дней?", "opts": [["Девять", 1], ["Три"], ["Шестнадцать"]], "why": "Каждую из трёх дат проверяем в каждом из трёх срезов."},
    q5: {"sec": "method", "q": "Что покажем при неполном новом файле?", "opts": [["Нулевой отчёт"], ["Предыдущий срез с его датой и сообщением", 1], ["Старые суммы под новой датой"]], "why": "Читатель должен понимать, какому периоду можно доверять."}
  };
  window.PAGE = {
    id:"de-15-1", short:"DE-15", title:"Договориться о результате", where:"модуль «Дата инженерия», тема 15 «Итоговый проект. Витрина продаж», страница 15.1",
    aiData:"Предложите четыре столбца. В `day` поместим день создания, в `orders` число заказов, в `paid` количество оплаченных по последнему статусу и в `sales` их сумму в целых рублях. Одна строка соответствует одному дню создания. Это зерно витрины. Дата среза будет общей для всей публикуемой версии.",
    scene: {parts, mount, info:"Условия приёмки", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Заказ 1032 появился 6 марта в 18:34:10. В 19:04:10 он перешёл в состояние `paid`. Ещё через три дня, 9 марта в 07:04:10, покупку отменили. Сумма заказа составляет 5 720 ₽. В каком отчёте теперь искать изменения?"},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "TEXT", "lang": "text", "code": "1032     5 720\n1071     7 480\n1153     8 030\n1181     2 500\n1193     3 510\nВсего   27 240"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import csv\nimport sqlite3\nfrom pathlib import Path\n\nfolder = Path(__file__).resolve().parent\ndef read(name):\n    with (folder / name).open(encoding=\"utf8\", newline=\"\") as f:\n        return list(csv.reader(f))[1:]\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nCREATE TABLE orders(order_id INTEGER PRIMARY KEY, day TEXT, amount INTEGER);\nCREATE TABLE events(order_id INTEGER, status TEXT, changed_at TEXT,\n                    PRIMARY KEY(order_id, changed_at));\n\"\"\")\ndb.executemany(\"INSERT INTO orders VALUES(?,?,?)\", read(\"orders.csv\"))\ndb.executemany(\"INSERT INTO events VALUES(?,?,?)\", read(\"events-12.csv\"))\nsql = (folder / \"reference.sql\").read_text(encoding=\"utf8\")\ndef snapshot(cut):\n    return db.execute(sql, {\"cutoff\": f\"2026-03-{cut} 00:00:00\"}).fetchall()\n\nfor cut in (\"09\", \"10\", \"12\"):\n    rows = snapshot(cut)\n    expected = [(d,int(n),int(p),int(s)) for k,d,n,p,s in read(\"expected.csv\") if k==cut]\n    assert rows == expected\n    print(cut, \"марта · шестое\", *rows[0][1:], \"всего\", sum(r[3] for r in rows))\n\ndb.execute(\"INSERT INTO orders VALUES(0,'2026-03-05',100)\")\ndb.execute(\"INSERT INTO events VALUES(0,'created','2026-03-05 01:00:00')\")\ndb.execute(\"INSERT INTO events VALUES(0,'paid','2026-03-09 00:00:00')\")\nassert snapshot(\"09\")[0][-1] == 0 and snapshot(\"10\")[0][-1] == 100\ndb.close()", "out": "09 марта · шестое 8 5 27240 всего 49120\n10 марта · шестое 8 4 21520 всего 47860\n12 марта · шестое 8 4 21520 всего 45000"}}, glossary:{"word1": {"t": "Зерно витрины", "en": "grain", "d": "Правило, которое описывает, чему соответствует одна строка результата."}, "word2": {"t": "Дата среза", "en": "cutoff date", "d": "В этом проекте начало суток, до которого берутся события."}, "word3": {"t": "Контрольный пример", "en": "acceptance example", "d": "Согласованный вход и ожидаемый результат, которые можно проверить вручную."}, "word4": {"t": "Карточка показателя", "en": "metric specification", "d": "Описание потребителя, правил расчёта, примеров и условий выдачи."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["reference.sql", "Независимый SQL-эталон с заданной границей"], ["contract.md", "Карточка показателя"], ["orders.csv", "Шестнадцать заказов магазина"], ["events-12.csv", "История на начало 12 марта"], ["expected.csv", "Девять контрольных строк для трёх срезов"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-15-1-sales-contract.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Договориться о результате». Задание — Не открывая таблицу ответов, посчитайте показатель за 7 марта на начало 9 марта. Какую сумму завысит расчёт по условию «заказ хотя бы раз оплачен»? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что меняется при переносе границы». Сравни условия «9 марта» и «12 марта». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Договориться о результате» есть раздел «Что делать, если к восьми данных нет». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
