(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Первый запрос", "Запрашиваем снимок v1 без курсора. Сервис вернул заказ и указание на продолжение.", "GET /orders", "snapshot=v1", "1017 и c1", "Ответ 200"], ["Общая запись", "Сохраним строку и позицию в одной транзакции. Теперь первую страницу можно не запрашивать снова.", "1017 и c1", "COMMIT", "1 заказ, курсор c1", "2 860 ₽"], ["Вторая страница", "Указываем полученную метку. Заказ 1068 и новый курсор также сохраняются вместе.", "GET /orders", "cursor=c1", "1068 и c2", "7 320 ₽"], ["Перезапуск", "Соединение закрыто после двух страниц. В новом соединении читаем состояние с диска.", "Файл SQLite", "Прочитать state", "Начать с c2", "2 заказа"], ["Ограничение", "Сервис просит подождать. Строк данных в ответе нет, контрольная точка сохраняется.", "GET /orders", "cursor=c2", "Retry-After 2", "Ответ 429"], ["Пауза", "На время паузы нет открытой записи в приёмнике. Следующий запрос пойдёт по прежнему адресу.", "Курсор c2", "Ждать 2 секунды", "Снова c2", "Попытка 2"], ["Третья покупка", "Теперь сервис вернул вазу и признак последней страницы. Сохраняем оба значения в одной транзакции.", "GET /orders", "cursor=c2", "1082 и null", "Ответ 200"], ["Проверка ключей", "Повторное открытие видит, что работа завершена. Список заказов сверяем с исходным снимком.", "4 обращения", "Сравнить пары", "3 разных номера", "9 360 ₽"]];
  const experiment = ["Когда случился обрыв", "Меняйте момент сбоя и условия выдачи. Учитывайте только надёжно записанные заказы. Последний вариант показывает ошибочный порядок подтверждения.", ["После остановки", "Первый запрос", "Итог"], [["До записи второй", [["1017", "c1", "Повторить чтение"], ["После повтора", "c2", "3 заказа"]], "9 360 ₽", "Порция 1068 ещё не принята. Старая точка c1 позволяет получить её снова."], ["Две страницы готовы", [["1017 и 1068", "c2", "Ответ 429"], ["После паузы", "c2", "3 заказа"]], "9 360 ₽", "После второго запроса с c2 приёмник пополняется ровно одним заказом."], ["Только одна попытка", [["1017 и 1068", "c2", "Ответ 429"], ["Конец запуска", "c2", "2 заказа"]], "7 320 ₽ пока", "Оставляем курсор на третьей странице. Публиковать полный снимок рано."], ["По две строки", [["1017 и 1068", "Страница 2", "Остался 1082"], ["Завершение", "Нет", "3 заказа"]], "Два запроса", "В варианте с двумя строками нет третьей страницы. Условный отказ на третьей не сработает."], ["Курсор раньше данных", [["Только 1017", "c2", "1068 пропущен"], ["После повтора", "c2", "2 заказа"]], "4 900 ₽ и пропуск", "Позиция уже сдвинута за 1068. Повтор чтения третьей страницы не вернёт потерянные 4 460 ₽."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "5.2";
  const parts = [{"n": "01", "name": "Страницы", "s": [0, 1]}, {"n": "02", "name": "Перезапуск", "s": [2, 3]}, {"n": "03", "name": "Пауза", "s": [4, 5]}, {"n": "04", "name": "Сверка", "s": [6, 7]}];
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
 title:"Возобновите приём со второй страницы",
 hint:"Меняйте момент остановки на второй порции из шести заказов. Добейтесь сообщения о конце при неполной копии и объясните потерю.",
 controls:[
  ["size","Заказов на странице",2,1,3,1],
  ["phase","Что сохранено перед остановкой","before",[["before","Ничего из порции"],["data","Только заказы"],["cursor","Только курсор"],["both","Вся порция"]]],
  ["limits","Ответов 429 на странице 3",1,0,3,1],
  ["budget","Попыток на страницу",3,1,3,1]
 ],
 render(v,u){
  const orders=[[1017,2860],[1068,4460],[1082,2040],[1101,700],[1102,1600],[1103,500]];
  const total=orders.length/v.size, ledger=new Map(), trail=[];
  let page=1, calls=0, seconds=0, duplicates=0, crashed=false, failed=false;
  while(page<=total){
   const chunk=orders.slice((page-1)*v.size,page*v.size);
   const stop=page===2&&!crashed;
   const blocked=page===3?v.limits:0;
   for(let i=1;i<=Math.min(blocked,v.budget);i++){
    calls++;
    if(i===v.budget){failed=true;trail.push(["Стр. 3","429, предел попыток","red"]);break;}
    seconds+=2;trail.push(["Стр. 3","429, ждём 2 с","gold"]);
   }
   if(failed) break;
   calls++;
   const write=!stop||v.phase==="data"||v.phase==="both";
   const advance=!stop||v.phase==="cursor"||v.phase==="both";
   if(write)for(let [key,amount] of chunk){if(ledger.has(key))duplicates++;ledger.set(key,amount);}
   trail.push(["Стр. "+page,(write?"Приняты ":"Без записи ")+chunk.map(r=>r[0]).join(", "),write?"teal":"gold"]);
   if(advance)page++;
   if(stop){crashed=true;trail.push(["Перезапуск",page<=total?"Позиция на странице "+page:"Получен признак конца","blue"]);}
  }
  const sum=[...ledger.values()].reduce((a,b)=>a+b,0);
  const missing=orders.filter(x=>!ledger.has(x[0])).map(x=>x[0]);
  return {
   result:"Запросов "+calls+", заказов "+ledger.size+", сумма "+u.num(sum)+" ₽",
   why:(failed?"Лимит попыток исчерпан. Продолжение на странице "+page+".":missing.length?"Курсор уже показывает конец. Сверка нашла пропуск.":"Все шесть ключей совпали.")+(missing.length?" Нет номеров "+missing.join(", ")+".":"")+(duplicates?" Повторно доставлено строк "+duplicates+". Сохранение по ключу исключило копии.":""),
   view:u.stats([["Паузы, с",seconds],["Страниц",total],["Повторных строк",duplicates]])+u.line(trail),
   tone:failed?"warn":missing.length?"bad":"ok"
  };
 },
 tests:[[{},"Запросов 5, заказов 6, сумма 12160"],[{phase:"cursor"},"заказов 4, сумма 9420"],[{phase:"data"},"заказов 6, сумма 12160"],[{phase:"both",limits:2,budget:2},"заказов 4, сумма 10060"],[{size:3,phase:"both"},"Запросов 2"],[{size:3,phase:"cursor"},"заказов 3, сумма 9360"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Какой курсор остался после 429 в сцене?", "opts": [["c1"], ["c2", 1], ["Признак завершения"]], "why": "До запроса была позиция c2. При отказе данных нет и сдвигать позицию нельзя."},
    q2: {"sec": "code", "q": "Что ограничивает page_budget в первом вызове?", "opts": [["Время ожидания HTTP"], ["Число полей заказа"], ["Число страниц за вызов", 1]], "why": "Первая часть клиента останавливается после двух успешных порций. Лимит попыток и ожидание задаются отдельно.", "code": "collect(db, fake_get, pause=lambda _: None, page_budget=2)", "lang": "python"},
    q3: {"sec": "method", "q": "Когда сохранить следующую позицию?", "opts": [["В одной транзакции с поступившими заказами", 1], ["Сразу после чтения заголовков"], ["До разбора тела ответа"]], "why": "Раздельная фиксация до записи может потерять страницу. При общей транзакции оба изменения переживают сбой вместе."},
    q4: {"sec": "method", "q": "Почему не стоит бесконечно повторять 400 от учебного сервиса?", "opts": [["Этот ответ означает окончание данных"], ["Параметры запроса требуют исправления", 1], ["Он означает две секунды ожидания"]], "why": "Неверный адрес сам не исправится. Конец обозначен null, а длительность передаётся через Retry-After."},
    q5: {"sec": "method", "q": "Что в наших условиях сохраняет список неизменным?", "opts": [["Размер страницы"], ["Само наличие курсора"], ["Гарантия конкретного снимка v1", 1]], "why": "Размер выдачи и курсор описывают чтение. Правила снимка отдельно определяют состав заказов."}
  };
  window.PAGE = {
    id:"de-5-2", short:"DE-05", title:"Как дочитать API после сбоя", where:"модуль «Дата инженерия», тема 05 «Как получать изменения из источников», страница 5.2",
    aiData:"Зафиксируем три заказа магазина за 8 марта в снимке `v1`. Сервис заранее упорядочил записи по номеру и отдаёт по одному заказу. На первой странице придёт 1017 с суммой 2 860 ₽, на второй 1068 с суммой 4 460 ₽, на третьей 1082 с суммой 2 040 ₽.",
    scene: {parts, mount, info:"Продолжение загрузки API", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"API — интерфейс, через который программы обмениваются запросами и ответами. У магазина есть адрес для чтения заказов. Вы отправляете запрос `GET` и получаете часть записей вместе с указанием, как прочитать следующую часть."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\nfrom tempfile import TemporaryDirectory\nfrom pathlib import Path\nfrom client import collect\n\n# Контракт тестового API. Одна запись на страницу, снимок v1.\npages = {\n    \"start\": {\"orders\": [[1017, 2860]], \"next\": \"c1\"},\n    \"c1\": {\"orders\": [[1068, 4460]], \"next\": \"c2\"},\n    \"c2\": {\"orders\": [[1082, 2040]], \"next\": None},\n}\nattempts = []\n\ndef fake_get(cursor):\n    attempts.append(cursor)\n    if cursor == \"c2\" and attempts.count(cursor) == 1:\n        return 429, \"2\", {}\n    return 200, None, pages[cursor]\n\nif __name__ == \"__main__\":\n    with TemporaryDirectory() as tmp:\n        path = Path(tmp) / \"demo.sqlite\"\n        db = sqlite3.connect(path)\n        collect(db, fake_get, pause=lambda _: None, page_budget=2)\n        db.close()\n\n        db = sqlite3.connect(path)\n        print(\"Возобновляем с\", db.execute(\"SELECT cursor FROM state\").fetchone()[0])\n        collect(db, fake_get, pause=lambda t: print(\"Пауза, секунд:\", t))\n        collect(db, fake_get)  # После завершения новых запросов нет.\n        rows = db.execute(\"SELECT * FROM orders ORDER BY id\").fetchall()\n        print(\"Заказы:\", rows)\n        assert rows == [(1017, 2860), (1068, 4460), (1082, 2040)]\n        assert attempts == [\"start\", \"c1\", \"c2\", \"c2\"]\n        db.close()", "out": "GET start попытка 1 ответ 200\nGET c1 попытка 1 ответ 200\nВозобновляем с c2\nGET c2 попытка 1 ответ 429\nПауза, секунд: 2\nGET c2 попытка 2 ответ 200\nЗаказы: [(1017, 2860), (1068, 4460), (1082, 2040)]"}}, glossary:{"word1": {"t": "API", "en": "Application programming interface", "d": "Согласованный способ обращения одной программы к другой."}, "word2": {"t": "Пагинация", "en": "Pagination", "d": "Получение большого ответа несколькими страницами."}, "word3": {"t": "Курсор", "en": "Cursor", "d": "Метка позиции для получения продолжения выдачи."}, "word4": {"t": "Контрольная точка", "en": "Checkpoint", "d": "Сохранённое состояние, с которого можно возобновить работу."}, "word5": {"t": "Тайм-аут", "en": "Timeout", "d": "Предельное время ожидания выбранной операции."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["client.py", "Общий клиент, контрольная точка и повторы"], ["http-demo.py", "Локальный HTTP-сервер и клиент с реальной паузой"], ["failures.py", "Проверки отказов и отмены неудачной порции"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-5-2-resumable-api.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как дочитать API после сбоя». Задание — Замените `page_budget=2` на `page_budget=1` в первой загрузке. Предскажите сохранённый курсор, число запросов за каждый запуск и конечное содержимое заказов. Затем подумайте, что сохранится, если все три попытки получить последнюю страницу вернут 429. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Когда случился обрыв». Сравни условия «До записи второй» и «Курсор раньше данных». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как дочитать API после сбоя» есть раздел «Что изменит новая покупка между страницами». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
