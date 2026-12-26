(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Список покупателей", "Первый запрос получает три профиля. Связанные заказы пока не прочитаны.", "Запрос клиентов", "Выбрать 1, 2 и 3", "3 объекта", "1 запрос"], ["Первый клиент", "Код просит длину коллекции. Для клиента 1 пришлось получить строки заказов.", "Клиент 1", "Чтение orders", "1017 и 1082", "2 запроса"], ["Второй клиент", "У второго профиля отдельная коллекция. Её нужно загрузить по другому ключу.", "Клиент 2", "Чтение orders", "1068", "3 запроса"], ["Нет покупок", "У третьего покупателя нет заказов. Чтобы это выяснить, программа всё равно отправила запрос в базу.", "Клиент 3", "Чтение orders", "Пустой ответ", "4 запроса"], ["Общий список", "В новом сеансе заранее запросим заказы для всей группы. Собираем три номера.", "selectinload", "Чтение клиентов", "Ключи 1, 2 и 3", "1 запрос"], ["Одна порция", "Заказы трёх клиентов выбраны одним условием. Повторный обход объектов запросов не создаёт.", "IN (1, 2, 3)", "Раздать покупки", "2, 1 и 0", "2 запроса"], ["Подсчёт в SQL", "Для сводки достаточно номеров и количества. Внешнее соединение сохраняет пустой профиль.", "LEFT JOIN", "COUNT по заказам", "2, 1 и 0", "1 запрос"], ["Граница порции", "Добавим пустые профили. Для связи в версии 2.0 понадобилось две порции, хотя заказов всего три.", "501 клиент", "500 ключей и 1 ключ", "502, 3 и 1", "Пары совпали"]];
  const experiment = ["Сколько раз программа обратится к базе", "Меняйте число клиентов и сравните все способы. Во всех вариантах в базе три заказа. В столбце «Заказы» считаются отдельные запросы коллекций.", ["Способ", "Клиенты или сводка", "Заказы", "Всего"], [["1 клиент", [["По одному", "1", "1", "2"], ["Порцией", "1", "1", "2"], ["Группировка", "1", "0", "1"]], "2, 2 и 1", "Один ключ не с чем объединять. Сводка всё равно получает готовое число за один запрос."], ["3 клиента", [["По одному", "1", "3", "4"], ["Порцией", "1", "1", "2"], ["Группировка", "1", "0", "1"]], "4, 2 и 1", "Даже пустая коллекция потребовала отдельного запроса в первом варианте. В порции три ключа."], ["501 клиент", [["По одному", "1", "501", "502"], ["Порцией", "1", "2", "3"], ["Группировка", "1", "0", "1"]], "502, 3 и 1", "Последний ключ не поместился в первую порцию из 500. Оба запроса заказов учитываются, включая пустой ответ."]]];
  const parts = [{"n": "01", "name": "Клиенты", "s": [0, 1]}, {"n": "02", "name": "Цикл", "s": [2, 3]}, {"n": "03", "name": "Общая загрузка", "s": [4, 5]}, {"n": "04", "name": "Сводка", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, gold, red, dim, rail, navy, each, path, dot, txt, badge, track, bars}) => {
    if(k===7) return bars([['По одному',502,red],['Пакет',3,gold],['JOIN',1,mint]]);
    const batch=k>=4;
    return badge(200,34,162,'Клиенты',blue)+
      each([2,1,0],(count,i)=>{
        const x=70+i*130, done=batch?k>=5:i<k;
        return track('M200 54V79H'+x+'V104',blue,.07*i)+badge(x,122,108,'№ '+(i+1),blue)+
          (done?track('M'+x+' 141V188',batch?mint:gold,.22+i*.08):path('M'+x+' 141V188',rail,2,'5 6'))+
          dot(x,205,21,done?mint:rail,navy)+txt(x,205,done?count:'?',21,done?mint:dim)+txt(x,245,'заказов',14,dim);
      })+(batch?path('M70 162H330',mint,2,'4 4'):'');
  });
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
 title:"Сколько заказов загрузится впустую",
 hint:"Откройте 1% из тысячи карточек. Сравните число команд и объём полученных данных. Затем откройте весь список.",
 controls:[
  ["n","Профилей в списке",1000,1,1501,1],
  ["share","Открыто карточек",1,0,100,1,"%"],
  ["orders","Заказов у каждого",10,0,15,1],
  ["ms","На одну команду без передачи строк",4,1,20,1,"мс"]
 ],
 render(v,u) {
  const opened=Math.floor(v.n*v.share/100), chunks=Math.ceil(v.n/500);
  const lazy=1+opened, batch=1+chunks, useful=opened*v.orders, unused=(v.n-opened)*v.orders;
  const rows=[[ "По одной",lazy,v.n+useful],["Всем сразу",batch,v.n+useful+unused]];
  const pieces=Array.from({length:chunks},(_,i)=>["Порция "+(i+1),"Ключей "+Math.min(500,v.n-i*500),"teal"]);
  return {
   result:"Команд по одной "+u.num(lazy)+", порциями "+batch+". Лишних заказов "+u.num(unused),
   why:"Открыто разных профилей "+u.num(opened)+" с округлением вниз. Для показа нужно получить заказов "+u.num(useful)+". "+(unused?"При общей загрузке остальные покупки тоже попадут в память.":"Оба способа вернули одинаковое число строк.")+" Расчёт времени учитывает только задержку на каждую команду.",
   tone:unused>useful?"warn":"ok",
   view:u.flow([["Профили",u.num(v.n),"blue"],...pieces])+
     u.table(["Как читать","Команд","Строк"],rows.map(([name,n,count])=>[name,u.num(n),u.num(count)]))+
     u.bars(rows.map(([name,n],i)=>[name,n*v.ms,i?"teal":"blue",u.num(n*v.ms)+" мс"]))
  };
 },
 tests:[[{},"по одной 11, порциями 3. Лишних заказов 9900"],[{share:100},"по одной 1001, порциями 3"],[{n:500},"порциями 2"],[{n:501},"порциями 3"],[{n:1001},"порциями 4"],[{share:0,n:3},"по одной 1, порциями 2. Лишних заказов 30"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Программа одним запросом получила трёх клиентов и по очереди открыла заказы каждого. У третьего покупок нет. На что ушёл четвёртый запрос?", "opts": [["На чтение заказов третьего клиента", 1], ["На повторный подсчёт всех покупок"], ["На загрузку следующей страницы профилей"]], "why": "При ленивой загрузке программа запрашивает заказы при первом обращении к связи. Только получив ответ для третьего клиента, она узнает, что список пуст."},
    q2: {"sec": "method", "q": "Программа уже получила 501 клиента и загружает заказы группами до 500 клиентов. Сколько дополнительных запросов за заказами она выполнит в режиме batch?", "opts": [["501"], ["2", 1], ["1"]], "why": "Заказы выбираются для 500 ключей и ещё одного. Отдельно учитывается запрос профилей."},
    q3: {"sec": "code", "q": "Что произойдёт с клиентом без покупок при COUNT(o.id) и LEFT JOIN?", "opts": [["Получит единицу"], ["Исчезнет"], ["Получит ноль", 1]], "why": "Левое соединение оставит профиль. Пустой номер заказа не входит в COUNT по полю.", "code": "SELECT c.id, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.buyer=c.id GROUP BY c.id", "lang": "sql"},
    q4: {"sec": "code", "q": "Все клиенты уже в памяти, но заказы ещё не читали. Что может вызвать запрос к базе при ленивой загрузке?", "opts": [["При первом чтении c.orders", 1], ["При чтении номера c.id"], ["При переходе к следующему клиенту"]], "why": "Для длины списка нужно получить сами заказы. Номера клиентов и список профилей уже доступны в памяти.", "code": "result = [(c.id, len(c.orders)) for c in clients]", "lang": "python"},
    q5: {"sec": "method", "q": "Почему два способа загрузки заказов сравнивают в разных сеансах ORM?", "opts": [["Чтобы база заново построила индексы"], ["Чтобы ранее прочитанные заказы не скрыли запросы", 1], ["Чтобы очистить буферы PostgreSQL перед вторым замером"]], "why": "Сеанс может повторно использовать прочитанные объекты. Данные таблиц при смене сеанса сохраняются."},
    q6: {"sec": "method", "q": "Менеджеру нужны номера всех заказов. Какой результат из урока уже содержит объекты покупок?", "opts": [["Число заказов из COUNT(o.id)"], ["Список клиентов без загрузки связей"], ["Клиенты после selectinload", 1]], "why": "Загрузка связи приносит строки заказов. Готовое количество и список без связей не содержат нужных номеров."}
  };
  window.PAGE = {
    id:"de-4-4", short:"DE-04", title:"SQLAlchemy и число запросов", where:"модуль «Дата инженерия», тема 04 «Как база выполняет запрос», страница 4.4",
    aiData:"Для проверки заведём в копии магазина три условных профиля и назначим им знакомые номера заказов. У клиента 1 два заказа, 1017 и 1082. У клиента 2 только 1068. У клиента 3 покупок нет. В этом упражнении связь заказов с покупателями придумана специально. Она отличается от исходной базы магазина.",
    scene: {parts, mount, info:"SQLAlchemy и запросы",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В Python можно написать `len(client.orders)` и получить число заказов. Если список уже в памяти, для этого достаточно узнать его длину. Если список ещё никто не загружал, обращение к полю `orders` может сначала отправить запрос в базу."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "print(len(log))\nprint(len(clients[0].orders), len(log))\nprint(len(clients[0].orders), len(log))\nprint(len(clients[1].orders), len(log))"}, "sample2": {"title": "Фрагмент на Python", "lang": "python", "code": "clients = session.scalars(query).all()\nresult = [(c.id, len(c.orders)) for c in clients]"}, "sample3": {"title": "Фрагмент на Python", "lang": "python", "code": "query = query.options(selectinload(Client.orders))"}, "sample4": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT c.id, COUNT(o.id)\nFROM customers c LEFT JOIN orders o ON o.buyer=c.id\nGROUP BY c.id\nORDER BY c.id"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\nCREATE TABLE customers(id INTEGER PRIMARY KEY);\nCREATE TABLE orders(id INTEGER PRIMARY KEY, buyer INTEGER);\nINSERT INTO orders VALUES (1017,1),(1082,1),(1068,2);\n\"\"\")\ndb.executemany(\"INSERT INTO customers VALUES (?)\", [(i,) for i in range(1, 502)])\nlog = []\ndb.set_trace_callback(log.append)\n\ndef report(mode, n):\n    log.clear()\n    if mode == \"group\":\n        result = db.execute(\"\"\"\n            SELECT c.id, COUNT(o.id)\n            FROM customers c LEFT JOIN orders o ON o.buyer=c.id\n            WHERE c.id<=? GROUP BY c.id ORDER BY c.id\n        \"\"\", (n,)).fetchall()\n    else:\n        counts = {key: 0 for key, in db.execute(\n            \"SELECT id FROM customers WHERE id<=? ORDER BY id\", (n,))}\n        keys = list(counts)\n        size = 1 if mode == \"lazy\" else 500\n        for i in range(0, n, size):\n            batch = keys[i:i+size]\n            marks = \",\".join(\"?\" for _ in batch)\n            sql = \"SELECT buyer FROM orders WHERE buyer IN (\" + marks + \")\"\n            for buyer, in db.execute(sql, batch):\n                counts[buyer] += 1\n        result = list(counts.items())\n    return result, len(log)\n\nfor n in (1, 3, 501):\n    reports = [report(m, n) for m in (\"lazy\", \"batch\", \"group\")]\n    assert reports[0][0] == reports[1][0] == reports[2][0]\n    calls = [r[1] for r in reports]\n    print(\"Клиентов:\", n, \"Запросов:\", *calls)\n    assert calls == [1+n, 1+(n+499)//500, 1]\n    if n == 3:\n        print(\"По клиентам:\", reports[0][0])\n        assert reports[0][0] == [(1, 2), (2, 1), (3, 0)]", "out": "Клиентов: 1 Запросов: 2 2 1\nКлиентов: 3 Запросов: 4 2 1\nПо клиентам: [(1, 2), (2, 1), (3, 0)]\nКлиентов: 501 Запросов: 502 3 1"}}, glossary:{"word1": {"t": "ORM", "en": "Object-relational mapping", "d": "Механизм связи объектов программы с записями реляционной базы."}, "word2": {"t": "Ленивая загрузка", "en": "Lazy loading", "d": "Получение связанных данных при первом обращении к ним."}, "word3": {"t": "Проблема N+1", "en": "N+1 problem", "d": "Один запрос списка и отдельный запрос связанных записей для каждого объекта."}, "word4": {"t": "Сеанс SQLAlchemy", "en": "SQLAlchemy Session", "d": "Объект, который отслеживает загруженные экземпляры и работу с базой."}, "word5": {"t": "Драйвер", "en": "Database driver", "d": "Компонент, через который программа отправляет команды базе."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["orm.py", "Три способа получить число покупок через SQLAlchemy 2.0"], ["orm-log.txt", "Журнал SQL и измеренные количества обращений"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-4-4-sqlalchemy-query-count.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «SQLAlchemy и число запросов». Задание — Замените в основном примере `COUNT(o.id)` на `COUNT(*)`. Определите, при каком из трёх размеров списка впервые нарушится проверка равенства. Затем верните исходную формулу и добавьте в испытания 500 клиентов. Предскажите число обращений. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько раз программа обратится к базе». Сравни условия «1 клиент» и «501 клиент». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «SQLAlchemy и число запросов» есть раздел «Когда два запроса удобнее одного». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
