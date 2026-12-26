(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Заказов много", "За 180 дней покупатели оформили 180 000 заказов. Для одного клиента нужна всего неделя.", "Клиент 108", "8–14 марта", "7 заказов", "180 000 строк"], ["Без указателя", "Первый план проверяет всю таблицу. Строки остальных покупателей не входят в сумму.", "Seq Scan", "433 + 714", "1 147 обращений", "7 совпадений"], ["Корень дерева", "В индексе сначала указан покупатель. По границам ключей выбираем нужную ветвь.", "108, 8 марта", "Поиск от корня", "Ветка с клиентом 108", "Нижняя граница"], ["Лист индекса", "Ключи за неделю идут подряд. На 15 марта диапазон заканчивается.", "108, 8 марта", "Читать до 15 марта", "Адреса заказов", "7 ключей"], ["Переход в таблицу", "Цены в индексе нет. Собираем адреса, чтобы прочитать нужные страницы вместе.", "Карта адресов", "Bitmap Heap Scan", "7 страниц таблицы", "21 580 ₽"], ["Учёт индекса", "В счётчике верхнего узла уже учтены обращения к дереву. Складываем попадания и чтения.", "7 попаданий", "Ещё 3 чтения", "10 обращений", "Было 1 147"], ["Частый клиент", "Клиент 7 покупает по 400 раз в день. Его заказы обнаруживаются на всех страницах.", "400 × 180", "72 000 заказов", "1 147 страниц данных", "40% заказов"], ["Цена поиска", "К таблице прибавим обращения к индексу. Для широкого фильтра работы по этому показателю стало больше.", "1 147 страниц", "Добавить 63 обращения", "1 210 обращений", "Было 1 147"]];
  const experiment = ["Какой диапазон придётся просмотреть", "В модели на каждой странице ровно сто заказов. Сравните ключи в диапазоне до проверки остальных условий и число страниц с нужными суммами.", ["Порядок полей", "Ключей", "Страниц данных"], [["108 за неделю", [["Клиент и дата", "7", "7"], ["Дата и клиент", "7 000", "7"]], "7 покупок", "Фильтр по клиенту превращает семь тысяч ключей недели в семь покупок. При первом порядке они идут подряд."], ["7 за неделю", [["Клиент и дата", "2 800", "70"], ["Дата и клиент", "7 000", "70"]], "2 800 покупок", "Даты те же. Покупки клиента 7 нашлись на всех семидесяти условных страницах недели."], ["7 за весь период", [["Клиент и дата", "72 000", "1 800"], ["Дата и клиент", "180 000", "1 800"]], "72 000 покупок", "Второй диапазон включает всё дерево модели. Обоим порядкам нужны все страницы данных."]]];
  const parts = [{"n": "01", "name": "Запрос", "s": [0, 1]}, {"n": "02", "name": "Дерево", "s": [2, 3]}, {"n": "03", "name": "Таблица", "s": [4, 5]}, {"n": "04", "name": "Сравнение", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, gold, ink, dim, rail, navy, repeat, path, box, dot, txt, badge, appear, track, bars, stack}) => {
    const many=k>=6;
    if(k===0) return txt(200,25,'Заказы клиента 108',18,blue)+
      repeat(7,i=>txt(38+i*54,92,8+i,18,mint)+stack(38+i*54,159,43,1,blue))+
      track('M25 199H375',mint)+txt(200,231,'8–14 марта · 7 заказов',18,mint);
    if(k===1||k===6) return txt(200,24,k===1?'Последовательное чтение':'Клиент 7 · 40% заказов',18,ink)+
      repeat(24,i=>{const x=32+i%8*48, y=61+Math.floor(i/8)*53;
        return appear(box(x-18,y-12,36,42,gold,gold+'1f',4)+
          repeat(3,j=>path('M'+(x-11)+' '+(y+10*j)+'h22',j===1&&k===6?mint:gold,2)),i*.019);
      })+txt(200,240,'Все 1 147 страниц',18,gold);
    if(k===5||k===7) return bars([['Без индекса',1147,blue],['С индексом',many?1210:10,many?gold:mint]]);
    return txt(200,22,'Индекс по клиенту и дате',18,ink)+
      path('M200 55V75M66 99V75H334V99')+path('M200 75V99')+
      track('M200 56V75H66V99',mint)+dot(200,49,9,blue,navy)+
      repeat(3,i=>badge(66+i*134,110,99,i?'…':'108',!i?mint:dim,30))+
      (k>=3?track('M66 125V154H350',mint,.24):'')+
      repeat(7,i=>stack(38+i*54,208,43,3,k<4?rail:mint))+
      txt(200,246,k===2?'От 8 марта':k===3?'До 15 марта':'7 страниц с совпадениями',18,k<4?dim:mint);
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
 title:"На каких страницах лежат заказы",
 hint:"Соберите по четыре заказа за три дня. Сначала измените их расположение в таблице, потом поменяйте порядок ключей в индексе.",
 controls:[
  ["days","Сколько дней с начала",3,1,6,1],
  ["freq","Заказов клиента из 20 в сутки",4,1,20,1],
  ["layout","Места покупок в каждом дне","across",[["across","Равномерно"],["front","В начале"]]],
  ["key","Порядок полей","buyer",[["buyer","Клиент, дата"],["day","Дата, клиент"]]]
 ],
 render(v,u){
  const counts=Array(24).fill(0);
  for(let day=0;day<v.days;day++)for(let i=0;i<v.freq;i++){
   const place=v.layout==="across"?Math.floor(20*i/v.freq):i;
   counts[day*4+Math.floor(place/5)]++;
  }
  const data=counts.filter(Boolean).length, matches=v.days*v.freq;
  const keys=v.key==="buyer"?matches:v.days*20, leaves=Math.ceil(keys/10);
  const cost=1+leaves+data;
  return {
   result:"Страниц таблицы "+data+", обращений с индексом "+cost+". Найдено покупок "+matches,
   why:"Ячейка показывает число совпадений на одной странице таблицы. Ключей в диапазоне "+keys+". Нижняя оценка числа листов равна "+leaves+". Добавляем корень и страницы с суммами. "+(cost===24?"Оба способа равны по счёту.":cost>24?"Лишних обращений по сравнению с полным просмотром "+(cost-24)+".":"Обращений удалось сэкономить "+(24-cost)+"."),
   view:u.strip(counts.map((n,i)=>[n?String(n):"·",n?"teal":i<v.days*4?"gold":"muted","День "+(1+Math.floor(i/4))+", страница "+(1+i)+", совпадений "+n]))+
    u.flow([["Корень","1","blue"],["Листы",String(leaves),"gold"],["Таблица",String(data),"teal"]])+
    u.bars([["С индексом",cost,cost>24?"red":"teal"],["Без индекса",24,"muted"]]),
   tone:cost<24?"ok":"warn"
  };
 },
 tests:[[{},"таблицы 12, обращений с индексом 15"],[{layout:"front"},"таблицы 3, обращений с индексом 6"],[{layout:"front",key:"day"},"индексом 10"],[{days:6,freq:10},"индексом 31"],[{days:1,freq:1},"индексом 3"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Суммы семи заказов лежат на семи разных страницах таблицы. В примере при поиске по индексу и чтении сумм понадобилось десять обращений к страницам. Откуда ещё три?", "opts": [["Нашлись три заказа за другую неделю"], ["Поиск адресов в индексе потребовал ещё трёх обращений", 1], ["Три суммы пришлось читать повторно"]], "why": "Семь страниц содержали суммы. Ещё три обращения понадобились для поиска адресов в индексе."},
    q2: {"sec": "method", "q": "Для запроса есть индекс по (buyer, day) без дополнительных полей. Откуда база возьмёт сумму заказа amount?", "opts": [["Из ключа в листе индекса"], ["Из корня индекса"], ["Из строки таблицы", 1]], "why": "В ключ входят покупатель и день. Для суммы нужно обратиться к строке в табличной куче."},
    q3: {"sec": "code", "q": "Как найти первый ключ за пределами недели 8–14 марта?", "opts": [["Искать начало 15 марта", 1], ["Искать начало 14 марта"], ["Искать конец 15 марта"]], "why": "Начало 15 марта исключено. Начало 14 марта убрало бы последний нужный день, а конец 15 марта добавил бы лишний.", "code": "hi = bisect_left(by_buyer, (buyer, stop))", "lang": "python"},
    q4: {"sec": "method", "q": "Нужны все заказы за 8 марта независимо от покупателя. В каком индексе они образуют один непрерывный диапазон ключей?", "opts": [["По клиенту и дате"], ["По дате и клиенту", 1], ["По сумме и дате"]], "why": "В первом поле ключа задаётся порядок всей выборки. Когда дата стоит первой, заказы за день идут подряд. Иначе их придётся искать внутри отдельных групп."},
    q5: {"sec": "method", "q": "В плане PostgreSQL указано local hit=433 read=714. Что означает второе число?", "opts": [["714 страниц уже находились в буферах базы"], ["714 страниц прочитали с накопителя"], ["714 страниц загрузили в буферы базы", 1]], "why": "База учитывает чтение в свои буферы. Страницы могла отдать память операционной системы, поэтому число физических чтений по этому счётчику определить нельзя."}
  };
  window.PAGE = {
    id:"de-4-1", short:"DE-04", title:"Страницы и индексы", where:"модуль «Дата инженерия», тема 04 «Как база выполняет запрос», страница 4.1",
    aiData:"Увеличим учебный магазин до 180 000 заказов. Суммы возьмём из чеков 8 марта, а номера заказов и клиентов сгенерируем заново. У нас 180 дней с 1 января по 29 июня 2026 года, по 1 000 покупок в день. Все заказы оплачены. Вместо одного огромного покупателя представьте агрегатор, через которого магазин принимает часть заказов.",
    scene: {parts, mount, info:"Поиск по индексу",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В таблице заказы лежат примерно в том порядке, в каком поступили в магазин. Между двумя покупками одного человека могут оказаться сотни чужих заказов. Без подсказки о том, где искать нужные строки, базе приходится просматривать таблицу целиком."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "CREATE INDEX by_client_day ON orders(buyer,day)"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from bisect import bisect_left\n\n# Порядок строк в таблице задаёт n. В условной странице по 100 строк.\ndef order(n):\n    slot = (37*n + 17) % 1000\n    buyer = 7 if slot < 400 else slot - 300\n    return buyer, n//1000, n\n\nrows = [order(n) for n in range(180_000)]\nby_buyer = sorted(rows)\nby_day = sorted((day, buyer, n) for buyer, day, n in rows)\n\ndef lookup(buyer, start, stop):\n    lo = bisect_left(by_buyer, (buyer, start))\n    hi = bisect_left(by_buyer, (buyer, stop))\n    hits = [n for _, _, n in by_buyer[lo:hi]]\n    pages = {n//100 for n in hits}\n    a = bisect_left(by_day, (start,))\n    b = bisect_left(by_day, (stop,))\n    other = [n for _, key, n in by_day[a:b] if key == buyer]\n    assert hits == other\n    total = sum((2040, 2860, 4460)[(n+17)%3] for n in hits)\n    return len(hits), b-a, len(pages), total\n\nnarrow = lookup(108, 66, 73)\nwide = lookup(7, 0, 180)\nprint(\"Клиент, дата | Дата | Страницы данных | Сумма\")\nprint(*narrow)\nprint(*wide)\nassert narrow == (7, 7000, 7, 21580)\nassert wide == (72000, 180000, 1800, 224640000)", "out": "Клиент, дата | Дата | Страницы данных | Сумма\n7 7000 7 21580\n72000 180000 1800 224640000"}}, glossary:{"word1": {"t": "Страница", "en": "Page", "d": "Блок фиксированного размера, с которым работает база."}, "word2": {"t": "Индекс", "en": "Index", "d": "Отдельная структура для поиска записей по выбранным полям."}, "word3": {"t": "Буфер", "en": "Buffer", "d": "Область памяти, в которой база удерживает прочитанную страницу."}, "word4": {"t": "Лист индекса", "en": "Leaf page", "d": "Страница нижнего уровня дерева с ключами и указателями к строкам таблицы."}, "word5": {"t": "Табличная куча", "en": "Heap", "d": "Основная область хранения строк таблицы в PostgreSQL."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["plan.sql", "Генератор 180 000 заказов и пять планов для PostgreSQL"], ["plan.txt", "Измерения на PostgreSQL 16.16 и суммы двух выборок"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-4-1-buyer-index.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Страницы и индексы». Задание — Вызовите `lookup(7, 66, 73)`. Заранее оцените, сколько заказов клиента пройдёт фильтр и сколько условных страниц займут его строки. Проверьте, достаточно ли поменять только номер покупателя, чтобы изменилось число ключей в диапазоне дат. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какой диапазон придётся просмотреть». Сравни условия «108 за неделю» и «7 за весь период». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Страницы и индексы» есть раздел «Что нельзя вывести из счётчика read». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
