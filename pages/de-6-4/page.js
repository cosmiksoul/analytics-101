(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Совпали номера", "На сайте и у кассы оказались свои клиенты 111. В обоих справочниках номер допустим.", "web · 111", "Сравнить номер", "desk · 111", "Кто это?"], ["Разводим ключи", "К местным номерам добавляем систему. Покупатель 812 у кассы пока тоже отдельная запись.", "2 справочника", "Источник и номер", "3 учётные записи", "3 заказа"], ["Кимбалл. Измерение", "Программа лояльности подтверждает связь записей 111 с сайта и 812 с кассы.", "web 111 и desk 812", "Проверка привязок", "Покупатель C7", "2 записи"], ["Кимбалл. Факты", "Витрина использует общий код. Одинаковые номера заказов из разных систем остаются разными.", "3 заказа", "Суммы по коду", "C7 · 5 260 ₽", "C9 · 1 200 ₽"], ["Инмон. Общее ядро", "Сохраним покупателя отдельно от его записей. У C7 найдутся две связанные строки.", "C7", "Связь с записями", "web 111 и desk 812", "2 записи"], ["Инмон. Витрина", "Из ядра берём заказы этих записей. Получаем тот же результат для отдела продаж.", "2 заказа C7", "4 460 + 800", "Витрина продаж", "5 260 ₽"], ["Data Vault. История", "Касса дважды сообщила уровень клиента. Обе записи относятся к одному ключу учётной записи.", "desk · 812", "Обычный → серебряный", "2 записи спутника", "1 ключ"], ["Data Vault. Выдача", "Для сводки используем связи заказов и подтверждённые общие коды. Исходные сведения остаются доступными.", "3 связи", "Таблица соответствий", "C7 и C9", "6 460 ₽"]];
  const experiment = ["Что потребуется к сроку", "Выберите условие проекта. Сравните, где сохранятся исходные сведения и какой результат нужно подготовить для аналитика.", ["Объект", "Число строк", "Назначение"], [["Отчёт к пятнице", [["Привязки", "3", "Найти код"], ["Покупатели", "2", "Общая группировка"], ["Факты", "3", "Сумма чека"]], "Звезда заказов", "Сначала выпускаем одну витрину. При изменении записанного кода проверим связанные факты и итог."], ["Два отдела с общими клиентами", [["Покупатели", "2", "Общие коды"], ["Учётные записи", "3", "Местные ключи"], ["Заказы", "3", "Связь с записью"]], "Общее ядро", "Оба отдела получают одинаковое определение клиента. Исправление связи потребует проверки обеих витрин."], ["Проверка прошлых статусов", [["Ключи записей", "3", "Сохранить источник"], ["Связи", "3", "Найти заказ"], ["История 812", "2", "Сравнить статусы"]], "Две версии статуса", "Саму историю статуса при новой привязке переписывать незачем. Аналитическую сводку обновим по новым правилам."]]];
  const parts = [{"n": "01", "name": "Номера", "s": [0, 1]}, {"n": "02", "name": "Кимбалл", "s": [2, 3]}, {"n": "03", "name": "Инмон", "s": [4, 5]}, {"n": "04", "name": "Data Vault", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, violet, gold, dim, rail, txt, appear, bars, graph}) => {
    const known=k>=2;
    if(k===6) return graph([[200,29,'desk · 812',157,blue],[200,130,'Обычный',171,dim],[200,229,'Серебряный',173,violet]],[[0,1,blue],[1,2,violet]]);
    if(k===5||k===7) return bars(k===5?[['web',4460,blue],['desk',800,violet]]:[['C7',5260,mint],['C9',1200,gold]],k===5?4460:5260,' ₽');
    return graph([[80,40,'web · 111',133,blue],[80,132,k?'desk · 812':'—',133,k?violet:rail],[80,224,'desk · 111',133,violet],
      [317,82,known?'C7':'?',104,known?mint:dim],[317,218,k>=3?'C9':'?',104,k>=3?gold:dim]],
      [[0,3,known?mint:null],[1,3,known?mint:null],[2,4,k>=3?gold:null]])+
      (k===3?appear(txt(317,127,'5 260 ₽',19,mint)+txt(317,177,'1 200 ₽',19,gold)):'');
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
 title:"Как исправить владельца покупок",
 hint:"В понедельник 812 ошибочно отнесли к C9. Переведите все покупки к C7 и найдите способ объяснить прежнее начисление.",
 controls:[
  ["store","Где определён покупатель","facts",[["facts","В каждом чеке"],["lookup","В одной связи"],["log","В истории решений"]]],
  ["orders","Чеков записи 812 по 800 ₽",1,1,12,1],
  ["reports","Сохранённых сводок по клиентам",2,0,6,1],
  ["audit","Нужно показать прежнюю привязку",false]
 ],
 render(v,u){
  const amount=800*v.orders,changed=v.store==="facts"?v.orders:1,kept=v.store==="log", fail=v.audit&&!kept;
  const val=n=>u.num(n)+" ₽";
  return {result:"Записей для исправления "+changed+" · сводок "+v.reports+" · C7 получит "+val(4460+amount),
   tone:fail?"bad":"ok",why:(kept?"Новое решение добавлено рядом с прежним.":"Предыдущее значение заменено без архива.")+" "+(fail?"Объяснить прошлое начисление по оставшимся данным не получится.":"Итог двух покупателей сохранился и равен "+val(5660+amount)+".")+(v.reports?" Сводки по клиентам нужно собрать заново.":" Сохранённых итогов нет."),
   view:u.table(["Клиент","Раньше","Теперь"],[["C7",val(4460),val(4460+amount)],["C9",val(1200+amount),val(1200)]])+
    u.flow([["Касса · 812",v.orders+" × 800 ₽","blue"],[kept?"Добавляем":v.store==="lookup"?"Меняем связь":"Меняем чеки",changed+" зап.","gold"],["История",kept?"Сохранена":"Нет",kept?"teal":fail?"red":"muted"]])};
 },
 tests:[[{},"исправления 1 · сводок 2 · C7 получит 5260"],[{orders:5},"исправления 5 · сводок 2 · C7 получит 8460"],[{orders:5,store:"log",audit:true},"исправления 1 · сводок 2 · C7 получит 8460"],[{orders:12,store:"lookup",reports:0},"сводок 0 · C7 получит 14060"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Независимые кассы сайта и магазина обе выдали номер заказа 1068. Каждая ведёт собственный счётчик. Почему надо сохранить обе покупки?", "opts": [["У двух заказов различаются суммы"], ["Один номер может быть выдан разными источниками", 1], ["Совпадение номера означает две части одной оплаты"]], "why": "Условие задачи гарантирует разные операции. Цена не доказывает уникальность, годы здесь не сравнивали."},
    q2: {"sec": "method", "q": "У C7 на сайте профиль 111 с покупкой на 4 460 ₽, на кассе — 812 с покупкой на 800 ₽. Профиль 111 на кассе потратил 1 200 ₽. Сколько потратил C7?", "opts": [["5 260 ₽", 1], ["5 660 ₽"], ["6 460 ₽"]], "why": "Складываем 4 460 и 800 ₽ по подтверждённым связям C7. При объединении двух местных номеров 111 вышло бы 5 660 ₽. Сумма 6 460 ₽ относится ко всему магазину."},
    q3: {"sec": "code", "q": "Что гарантирует такой ключ в таблице привязок?", "opts": [["Для человека допустим только один местный номер"], ["В разных системах номера не повторяются"], ["В одной системе у номера только одна привязка", 1]], "why": "Ограничена именно пара. Разным парам разрешено ссылаться на одного человека.", "code": "primary key(src, local_id)", "lang": "python"},
    q4: {"sec": "method", "q": "Касса сменила уровень клиента 812 с обычного на серебряный. Где в примере Data Vault найти прежний уровень?", "opts": [["В узле клиента"], ["В спутнике клиента", 1], ["В связи клиента с заказом"]], "why": "Узел хранит идентификатор профиля, связь показывает его заказы. Изменения уровня и время их загрузки хранятся в спутнике."},
    q5: {"sec": "method", "q": "В двух отчётах по два клиента и по 6 460 ₽ продаж. Что ещё сверить перед начислением бонусов каждому клиенту?", "opts": [["Число покупок по каждому каналу"], ["Средний чек по магазину"], ["Владельца каждого заказа", 1]], "why": "При неверной группировке и число клиентов, и общая сумма остаются прежними."}
  };
  window.PAGE = {
    id:"de-6-4", short:"DE-06", title:"Три подхода к объединению источников", where:"модуль «Дата инженерия», тема 06 «Хранилище и история заказов», страница 6.4",
    aiData:"У сайта возьмём один заказ из `shop`. Покупатель 111 оформил заказ 1068 на 4 460 ₽. Для занятия добавим кассу `desk`. У кассы собственный заказ 1068 на 1 200 ₽ от клиента 111 и заказ 1070 на 800 ₽ от клиента 812. Заказы в этой задаче разные. Касса не копирует покупки сайта.",
    scene: {parts, mount, info:"Два источника заказов",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"У сайта и кассы свои справочники покупателей. Каждый ведёт нумерацию с единицы, поэтому номер 111 имеет смысл только вместе с названием системы. Чтобы связать учётные записи одного человека, понадобится подтверждение из программы лояльности."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\npragma foreign_keys=on;\ncreate table account_hub(src text, local_id int, loaded text,\n primary key(src,local_id));\ninsert into account_hub values\n ('web',111,'2026-03-09'),('desk',111,'2026-03-09'),('desk',812,'2026-03-09');\ncreate table order_hub(src text, num int, loaded text, primary key(src,num));\ninsert into order_hub values\n ('web',1068,'2026-03-09'),('desk',1068,'2026-03-09'),('desk',1070,'2026-03-09');\ncreate table buyer_link(src text, num int, local_id int, loaded text,\n primary key(src,num,local_id),\n foreign key(src,num) references order_hub,\n foreign key(src,local_id) references account_hub);\ninsert into buyer_link values\n ('web',1068,111,'2026-03-09'),('desk',1068,111,'2026-03-09'),\n ('desk',1070,812,'2026-03-09');\ncreate table account_sat(src text, local_id int, loaded text, tier text,\n primary key(src,local_id,loaded),\n foreign key(src,local_id) references account_hub);\ninsert into account_sat values\n ('desk',812,'2026-03-09','basic'),('desk',812,'2026-03-10','silver');\ncreate table mapping(src text, local_id int, customer text,\n primary key(src, local_id));\ninsert into mapping values ('web',111,'C7'),('desk',111,'C9'),('desk',812,'C7');\ncreate table sales(src text, num int, amount int, primary key(src,num));\ninsert into sales values ('web',1068,4460),('desk',1068,1200),('desk',1070,800);\ncreate view linked as select src,num,local_id,amount\n from sales join buyer_link using(src,num);\n\"\"\")\nbad = list(db.execute(\"\"\"\n    select local_id,sum(amount) from linked group by local_id order by local_id\n\"\"\"))\ngood = list(db.execute(\"\"\"\n    select customer,sum(amount) from linked join mapping using(src,local_id)\n    group by customer order by customer\n\"\"\"))\nprint(bad)\nprint(good)\nprint(list(db.execute(\"select loaded,tier from account_sat order by loaded\")))\nassert bad == [(111, 5660), (812, 800)]\nassert good == [(\"C7\", 5260), (\"C9\", 1200)]", "out": "[(111, 5660), (812, 800)]\n[('C7', 5260), ('C9', 1200)]\n[('2026-03-09', 'basic'), ('2026-03-10', 'silver')]"}}, glossary:{"word1": {"t": "Таблица соответствий", "en": "Crosswalk table", "d": "Переводит ключ одной системы в идентификатор другой."}, "word2": {"t": "Нормализация", "en": "Normalization", "d": "Разделение зависимых сведений по таблицам, которое помогает избежать неоднозначных обновлений."}, "word3": {"t": "Узел", "en": "Hub", "d": "Таблица ключей одного типа объектов в Data Vault."}, "word4": {"t": "Связь", "en": "Link", "d": "В Data Vault запись об отношении между ключами узлов."}, "word5": {"t": "Спутник", "en": "Satellite", "d": "Таблица описательных сведений об объекте или связи с историей поступления."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-6-4-combine-sources.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Три подхода к объединению источников». Задание — Программа лояльности отозвала привязку 812 до повторной проверки. Сохраните все продажи и покажите, как распределятся суммы при отсутствии этой строки в таблице соответствий. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что потребуется к сроку». Сравни условия «Отчёт к пятнице» и «Проверка прошлых статусов». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Три подхода к объединению источников» есть раздел «Решение для нашего магазина». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
