(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Два прежних заказа", "Суммы уже перевели в копейки. Старый читатель запрашивает только номер и сумму.", "1017 и 1068", "Выбрать id, cents", "2 поля", "Версия 1"], ["Проверка клиента", "Запрос перечисляет обе колонки. Добавление новой не изменит длину ответа.", "Старый отчёт", "Явный список полей", "Две переменные", "Чтение работает"], ["Добавляем валюту", "Пока документов нет, поле разрешено оставить пустым. Оба старых чека ждут сверки.", "2 строки", "Добавить currency", "2 пропуска", "Версия 2"], ["Склад ещё работает", "К двум чекам добавился третий. Клиент передал только знакомые поля.", "1082, 204 000", "Вставить без кода", "3 пропуска", "Заказ принят"], ["Документы кассы", "Подтверждения пришли для двух номеров. Третий пока нельзя включить в рублёвый итог.", "1017 и 1068", "Поставить RUB", "Остался 1082", "1 пропуск"], ["Смена закончилась", "Старый клиент больше не пишет. Подтверждение третьего заказа устраняет последний пробел.", "1082", "Поставить RUB", "936 000 копеек", "0 пропусков"], ["Проверка нового клиента", "Новый заказ пришёл с кодом BYN. Теперь можно требовать валюту при каждой вставке.", "9001, 50 BYN", "Установить NOT NULL", "4 заполненных кода", "Версия 3"], ["Два итога", "Разделим копейки на сто внутри каждой группы. Общей суммы без курса у нас нет.", "4 чека", "Группа по currency", "9 360 RUB и 50 BYN", "2 валюты"]];
  const experiment = ["Кому помешает изменение", "Выберите порядок перехода. Склад пишет два поля, а отчёт ожидает два значения в каждой строке. Найдите первый отказ.", ["Шаг", "Программа", "Результат"], [["Сразу NOT NULL", [["До поставки", "База", "2 старых пропуска"], ["Ужесточение", "Миграция", "Отказ"]], "Нет версии 3", "Ограничение нельзя установить, пока у двух прежних чеков нет кода."], ["Оставить SELECT *", [["Добавление", "База", "3 поля"], ["Чтение", "Отчёт", "Ждёт 2 поля"]], "Ошибка распаковки", "Старый читатель получил три значения. Даже верное заполнение кодов не уменьшит число столбцов."], ["Рано закрыть запись", [["Заполнить два", "База", "0 пропусков"], ["Установить NOT NULL", "База", "Успех"], ["Вставить 1082", "Склад", "Отказ"]], "Нет заказа 1082", "В момент проверки пропусков не было. Прежний загрузчик остался на смене без поддержки нового поля."], ["Переход по этапам", [["Явные поля", "Отчёт", "2 значения"], ["Запись 1082", "Склад", "Принята"], ["Сверка и 9001", "База", "0 пропусков"], ["NOT NULL", "База", "Успех"]], "4 заказа", "До установки ограничения обновили обе программы и сверили три старых заказа с кассой."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "3.3";
  const parts = [{"n": "01", "name": "Старая схема", "s": [0, 1]}, {"n": "02", "name": "Переход", "s": [2, 3]}, {"n": "03", "name": "Проверки", "s": [4, 5]}, {"n": "04", "name": "Итоги", "s": [6, 7]}];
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
 title:"Можно ли уже потребовать валюту",
 hint:"Проведите 9001 через старый загрузчик. Добейтесь нуля пропусков и проверьте, все ли коды согласуются с кассой.",
 controls:[
  ["add","Как добавить поле","null",[["null","Допустить пропуск"],["rub","Подставить RUB"],["strict","Сразу NOT NULL"]]],
  ["docs","Старых чеков с подтверждением",3,0,3,1],
  ["modern","Загрузчик 9001 передаёт BYN",false],
  ["reader","Старый отчёт перечисляет два поля",true]
 ],
 render(v,u){
  const start=[[1017,286000],[1068,446000],[1082,204000],[9001,5000]];
  if(v.add==="strict")return {
   result:"Изменение остановлено на 2 старых заказах",
   why:"У 1017 и 1068 при добавлении обязательного поля нет значения. Сначала нужно изменить схему так, чтобы эти записи можно было сохранить.",
   tone:"bad", view:u.line([["Версия 1","Уже записаны два заказа","teal"],["Добавление поля","Нельзя оставить валюту пустой","red"],["Дальше","Поставка 1082 и 9001 ещё не началась","muted"]])
  };
  const totals={RUB:0,BYN:0}, flagged=[];
  let empty=0,unsupported=0,wrong=0;
  const rows=start.map(([id,value],i)=>{
   const isNew=i===3, proved=isNew?v.modern:i<v.docs;
   const expected=isNew?"BYN":"RUB";
   const actual=proved?expected:v.add==="rub"?"RUB":null;
   if(!actual)empty++; else totals[actual]+=value;
   if(!proved){flagged.push(i);unsupported++;}
   if(actual&&isNew&&actual!==expected)wrong++;
   return [id,u.num(value),actual||"—",proved?"Подтверждён":actual?(isNew?"Нужен BYN":"Проверить"):"Нет кода"];
  });
  return {
   result:"Пропусков "+empty+", без подтверждения "+unsupported+". Ошибок чтения "+Number(!v.reader),
   why:(wrong?"Заказ 9001 попал в RUB по умолчанию. У кассы он в BYN.":unsupported?"Сверьте выделенные строки до окончательного перехода.":"Для четырёх сумм валюта подтверждена.")+(v.reader?" Старый запрос по двум полям выполняется. Раздельные итоги рассчитаны новой программой.":" SELECT * возвращает три поля. Старый отчёт ожидает два."),
   tone:wrong||!v.reader?"bad":unsupported?"warn":"ok",
   view:u.table(["Чек","Копейки","Код","Сверка"],rows,flagged)+u.stats([["RUB",u.num(totals.RUB/100)],["BYN",u.num(totals.BYN/100)],["Можно задать NOT NULL",empty?"Нет":"Да"]])
  };
 },
 tests:[[{},"Пропусков 1, без подтверждения 1"],[{docs:1},"Пропусков 3"],[{add:"rub"},"Пропусков 0, без подтверждения 1"],[{modern:true,reader:false},"подтверждения 0. Ошибок чтения 1"],[{add:"strict"},"на 2 старых"],[{modern:true},"Пропусков 0, без подтверждения 0"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Какой номер остался после первой сверки в сцене?", "opts": [["1082", 1], ["1017"], ["9001"]], "why": "Документы 1017 и 1068 уже поступили, склад добавил 1082 без кода. Номер 9001 появится позже."},
    q2: {"sec": "code", "q": "Почему временная проверка пропускает NULL?", "opts": [["SQLite не выполняет CHECK"], ["Условие для NULL не даёт ложного результата", 1], ["NULL автоматически превращается в RUB"]], "why": "CHECK отвергает ложь. Отсутствующий код остаётся пустым и требует отдельной проверки.", "code": "CHECK (currency IN ('RUB','BYN'))", "lang": "python"},
    q3: {"sec": "method", "q": "Какому дню в UTC соответствует 9 марта в 00:09:59 при смещении +03:00?", "opts": [["9 марта"], ["10 марта"], ["8 марта", 1]], "why": "Вычитаем три часа и переходим на предыдущий день. Прибавление часов дало бы неверное направление."},
    q4: {"sec": "method", "q": "В какой момент безопаснее потребовать валюту?", "opts": [["После обновления загрузчиков и сверки пропусков", 1], ["После первого чека в старой базе"], ["При первом успешном чтении отчёта"]], "why": "Чтение не проверяет запись. Старые данные и все активные загрузчики должны соответствовать новому требованию."},
    q5: {"sec": "method", "q": "Почему нельзя сложить 936 000 и 5 000 в один денежный итог?", "opts": [["Вторая сумма слишком мала"], ["У копеек разные валюты", 1], ["Целые числа в SQL нельзя складывать"]], "why": "Арифметика допустима, но общей единицы измерения нет. Размер заказа на это не влияет."}
  };
  window.PAGE = {
    id:"de-3-3", short:"DE-03", title:"Типы данных и изменение схемы", where:"модуль «Дата инженерия», тема 03 «Как устроена база магазина», страница 3.3",
    aiData:"В базе `shop` суммы записаны в целых рублях. Для этого упражнения сделаем копию двух заказов в таблице `bills` и умножим каждую сумму на 100. У заказа 1017 получится 286 000 копеек, у 1068 — 446 000. Загрузчик в упражнении уже присылает копейки. Мы меняем только способ указать валюту.",
    scene: {parts, mount, info:"Валюта в заказах", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В два часа дня вы обновили базу. На ноутбуке менеджера работает новая программа, а на складе до конца смены запускают старую. Она отправляет номер заказа и сумму, без валюты. Сможет ли магазин принять заказ до обновления склада?"},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "for order_id, cents in db.execute(\"SELECT * FROM bills\"):\n    print(order_id, cents)"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT b.id, b.currency, p.currency AS confirmed\nFROM bills AS b\nLEFT JOIN proof AS p ON p.id=b.id\nWHERE p.id IS NULL OR b.currency IS NULL\n   OR b.currency <> p.currency"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from datetime import datetime, timezone\nimport sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"CREATE TABLE bills(id INTEGER PRIMARY KEY, cents INTEGER NOT NULL)\")\nold = \"INSERT INTO bills(id,cents) VALUES (?,?)\"\ndb.executemany(old, [(1017, 286000), (1068, 446000)])\ndb.execute(\"\"\"ALTER TABLE bills ADD COLUMN currency TEXT\n              CHECK (currency IN ('RUB','BYN'))\"\"\")\ndb.execute(old, (1082, 204000))\n\ndef missing():\n    return [r[0] for r in db.execute(\n        \"SELECT id FROM bills WHERE currency IS NULL ORDER BY id\")]\n\nprint(\"После старой загрузки:\", missing())\ndb.execute(\"UPDATE bills SET currency='RUB' WHERE id IN (1017,1068)\")\nassert missing() == [1082]\nprint(\"До последней сверки:\", missing())\n\n# Пришло подтверждение по третьему чеку. Старый загрузчик остановлен.\ndb.execute(\"UPDATE bills SET currency='RUB' WHERE id=1082\")\ndb.execute(\"INSERT INTO bills VALUES (9001, 5000, 'BYN')\")\nassert missing() == []\ndb.execute(\"\"\"CREATE TABLE checked(\n    id INTEGER PRIMARY KEY, cents INTEGER NOT NULL,\n    currency TEXT NOT NULL CHECK (currency IN ('RUB','BYN'))\n) STRICT\"\"\")\ndb.execute(\"INSERT INTO checked SELECT id,cents,currency FROM bills\")\nrows = db.execute(\"\"\"SELECT currency,SUM(cents) FROM checked\n                     GROUP BY currency ORDER BY currency\"\"\").fetchall()\nprint(\"По валютам:\", rows)\nassert rows == [('BYN', 5000), ('RUB', 936000)]\nstamp = datetime.fromisoformat(\"2026-03-09T00:09:59+03:00\")\nprint(\"В UTC:\", stamp.astimezone(timezone.utc).isoformat())", "out": "После старой загрузки: [1017, 1068, 1082]\nДо последней сверки: [1082]\nПо валютам: [('BYN', 5000), ('RUB', 936000)]\nВ UTC: 2026-03-08T21:09:59+00:00"}}, glossary:{"word1": {"t": "Миграция", "en": "Schema migration", "d": "Управляемый переход к новой структуре базы вместе с переносом или заполнением данных."}, "word2": {"t": "Обратная совместимость", "en": "Backward compatibility", "d": "Возможность старой программы работать с новой версией базы."}, "word3": {"t": "Значение по умолчанию", "en": "Default value", "d": "Значение, которое база подставляет при вставке, если поле пропустили."}, "word4": {"t": "Ограничение", "en": "Constraint", "d": "Правило, которое база проверяет при записи данных."}, "word5": {"t": "Масштаб", "en": "Scale", "d": "Число десятичных разрядов после запятой для рассматриваемого денежного типа."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["migration.sql", "Три версии временной таблицы в PostgreSQL 16"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-3-3-adding-currency.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Типы данных и изменение схемы». Задание — Замените в коде валюту заказа 9001 на `NULL` в SQL. Предскажите, какая команда остановит проверку первой. Затем подставьте вместо `NULL` значение `'EUR'`. Объясните разницу. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кому помешает изменение». Сравни условия «Сразу NOT NULL» и «Переход по этапам». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Типы данных и изменение схемы» есть раздел «Как вернуться к старой программе». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
