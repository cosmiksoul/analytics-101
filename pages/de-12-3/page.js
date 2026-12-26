(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Коды доставки", "У справочника есть по одному названию на каждый код. В отчёте ждём одну строку на заказ.", "64 заказа", "33 кода", "Левое соединение", "64 строки"], ["Профиль ключей", "У каждого чётного номера указан ноль. Все прочие районы встретились по одному разу.", "Код 0", "Подсчёт заказов", "32 из 64", "50%"], ["Обычные районы", "Сначала разложим только заказы с известным районом. По остатку от деления на четыре каждый раздел получит поровну.", "Коды 1–32", "4 раздела", "8, 8, 8, 8", "По 8 заказов"], ["Неизвестный район", "Нулевой ключ всегда даёт нулевой остаток. Все такие записи присоединятся к первой восьмёрке.", "32 нуля", "Ещё 32 в раздел 0", "40, 8, 8, 8", "Разница в 5 раз"], ["Удваиваем разделы", "Обычных заказов на каждом участке стало четыре. Частый ключ всё ещё неделим при этом правиле.", "8 разделов", "32 + 4", "Максимум 36", "Было 40"], ["Настоящий Spark", "Функция Spark распределяет числа иначе. В самом большом разделе опять собралась большая часть заказов.", "64 заказа", "По коду района", "14, 39, 6, 5", "Максимум 39"], ["Передаём справочник", "Сделаем поиск района местным. Заказы останутся в тех частях, в которых были созданы.", "33 строки справа", "Рассылка", "По 16 заказов", "4 исходные части"], ["Сверяем ответ", "Каждое совпадение проверяем по номеру, коду и названию. Считаем повторные строки отдельно.", "Два способа", "Сравнение строк", "64 совпадения", "32 с кодом 0"]];
  const experiment = ["Как изменится самая большая часть", "Меняйте число нулей, затем число разделов и размер копии справочника. Для распределения в этой таблице используется остаток от деления.", ["Показатель", "Значение", "Единица"], [["Нет нулей", [["Разделов", "4", "шт."], ["Максимум", "16", "строк"], ["Остальные", "16", "строк"]], "Нагрузка равна", "Все 64 кода разные, при делении на четыре остатки встречаются поровну."], ["Нулей четверть", [["Разделов", "4", "шт."], ["Максимум", "28", "строк"], ["Остальные", "12", "строк"]], "28 в первой части", "Распределились 48 обычных записей. К двенадцати добавились 16 нулей."], ["Нулей половина", [["Разделов", "4", "шт."], ["Максимум", "40", "строк"], ["Остальные", "8", "строк"]], "40 в первой части", "Половина всех записей уже имеет один код, кроме них в раздел 0 попали восемь обычных."], ["Восемь разделов", [["Разделов", "8", "шт."], ["Максимум", "36", "строк"], ["Остальные", "4", "строк"]], "Меньше на 4 строки", "Положение 32 одинаковых ключей не изменилось. Уменьшилась добавка от прочих заказов."], ["Копия 2 МиБ", [["На процесс", "2", "МиБ"], ["На четыре", "8", "МиБ"], ["Запас на процесс", "32", "МиБ"]], "Копия помещается", "При рассылке заказы можно оставить четырьмя частями по 16. У отдельного процесса остаётся 30 МиБ запаса."], ["Копия 48 МиБ", [["На процесс", "48", "МиБ"], ["На четыре", "192", "МиБ"], ["Запас на процесс", "32", "МиБ"]], "Не хватает 16 МиБ", "Полная копия нужна каждому процессу. Для этой оценки рассылку исключаем."]]];
  const parts = [{"n": "01", "name": "Справочник", "s": [0, 1]}, {"n": "02", "name": "Перекос", "s": [2, 3]}, {"n": "03", "name": "Больше задач", "s": [4, 5]}, {"n": "04", "name": "Рассылка", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, red, bars}) => {
    const rows=[[32,32],[32,32],[8,8,8,8],[40,8,8,8],[36,4,4,4,4,4,4,4],[14,39,6,5],[16,16,16,16],[16,16,16,16]][k];
    return bars(rows.map((v,i)=>[k<2?i?'Прочие':'Код 0':'P'+i,v,v>16&&k>=3?red:i%2?blue:mint]),40);
  }, [3,5]);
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
  title:'Какая задача задержит соединение',
  hint:'У половины заказов район неизвестен. Добавьте второе название для кода 0. Исправит ли рассылка число строк ответа?',
  controls:[
    ['count','Заказы с кодом 0',32,0,64,4],
    ['parts','Разделов при обмене','4',[['2','2'],['4','4'],['8','8']]],
    ['mode','Как соединять','shuffle',[['shuffle','Обмен по коду'],['copy','Рассылка']]],
    ['mb','Копия справочника',2,2,48,2,'МиБ'],
    ['duplicate','Две записи для кода 0',false]
  ],
  render(v,u){
    const copy=v.mode==='copy', n=copy?4:Number(v.parts);
    const rows=Array.from({length:n},()=>[0,0]);
    for(let i=0;i<64;i++){
      const rank=(i%4)*16+Math.floor(i/4);
      const key=rank<v.count?0:rank-v.count+1;
      const p=copy?Math.floor(i/16):key%n;
      rows[p][0]++;rows[p][1]+=key===0&&v.duplicate?2:1;
    }
    const total=rows.reduce((s,r)=>s+r[1],0), peak=Math.max(...rows.map(r=>r[1]));
    const fail=copy&&v.mb>32;
    return {
      result:'Строк по условию '+total+' · максимум у задачи '+peak+' · '+(fail?'лимит памяти превышен':total>64?'есть дубли':'без дублей'),
      why:(total>64?'Дубли кода 0 дали лишних строк '+(total-64)+'. ':'Одно соответствие на каждый заказ. ')+
       (fail?'Это прогноз до запуска. Копия не помещается в 32 МиБ.':copy?'У каждого из четырёх исходных разделов 16 заказов.':v.count?'Все заказы с нулём идут в один раздел.':'Кодов с нулём в этом наборе нет.'),
      view:u.bars(rows.map(([a,b],i)=>['№ '+i,b,b===peak?'gold':'teal',a+' → '+b]))+
        u.code('До соединения → после соединения')+
        u.stats([['Для обмена',64+v.mb+' МиБ','blue'],['Четыре копии',4*v.mb+' МиБ',v.mb>32?'red':'teal']]),
      tone:fail||total!==64?'bad':peak>2*64/n?'warn':'ok'
    };
  },
  tests:[[{},'Строк по условию 64 · максимум у задачи 40'],[{duplicate:true},'96 · максимум у задачи 72'],[{mode:'copy',duplicate:true},'96 · максимум у задачи 24'],[{mode:'copy',mb:48},'лимит памяти превышен'],[{parts:'8'},'максимум у задачи 36']]
};
  const questions = {
    q1: {"sec": "idea", "q": "В примере 32 заказа с кодом района 0 и ещё 32 с кодами от 1 до 32. Раздел выбирают по остатку от деления кода. Почему при переходе с четырёх разделов на восемь максимальная нагрузка снизилась лишь с 40 заказов до 36?", "opts": [["Поровну разделили только заказы без района"], ["Все 32 заказа с нулевым кодом попали в один раздел", 1], ["В каждом разделе сохранилось по восемь обычных заказов"]], "why": "Ноль даёт один и тот же остаток при обоих делителях. К 32 заказам без района раньше добавлялись восемь обычных, теперь четыре. Так и получились 40 и 36."},
    q2: {"sec": "code", "q": "В плане этого соединения появился BroadcastExchange со стороны ref. Как теперь исполнители получают данные для поиска района?", "opts": [["Каждый получает полную копию справочника районов", 1], ["Каждый получает свой диапазон кодов района"], ["Каждый получает копию таблицы заказов"]], "why": "Подсказка F.broadcast(ref) относится к справочнику. С его копией исполнитель может найти район на месте, без перераспределения заказов по коду.", "code": "orders.join(F.broadcast(ref), \"code\", \"left\")", "lang": "sql"},
    q3: {"sec": "method", "q": "В справочнике есть строка с кодом 0 и строка с NULL. Столбец code в заказе сравнивают с кодом справочника обычным знаком равенства в SQL. Какие пары совпадут?", "opts": [["И два нуля, и два NULL"], ["Ни два нуля, ни два NULL"], ["Совпадут только два нулевых кода", 1]], "why": "Условие 0 = 0 истинно. У сравнения NULL = NULL результат неизвестен, поэтому такая пара не удовлетворяет условию соединения. При левом соединении сам заказ сохранится."},
    q4: {"sec": "method", "q": "После замены способа соединения в обоих результатах по 64 строки. Как убедиться, что для каждого заказа сохранились все соответствия?", "opts": [["Сравнить число заказов по каждому району"], ["Сверить полные строки и частоту каждой из них", 1], ["Сопоставить списки уникальных номеров заказов"]], "why": "Два заказа могли обменяться районами. Тогда и число заказов по районам, и список номеров останутся прежними. Сравнение полных строк с учётом повторов обнаружит подмену."},
    q5: {"sec": "method", "q": "У каждого из четырёх исполнителей есть 32 МиБ свободной памяти под справочник. При каком размере готовой копии рассылка превысит лимит отдельного исполнителя?", "opts": [["48 МиБ", 1], ["2 МиБ"], ["24 МиБ"]], "why": "Каждый исполнитель хранит копию целиком. Для 48 МиБ его памяти недостаточно. Четыре копии по 24 МиБ занимают в сумме 96 МиБ, но каждая помещается в свой лимит."}
  };
  window.PAGE = {
    id:"de-12-3", short:"DE-12", title:"Почему одна задача отстаёт в Spark", where:"модуль «Дата инженерия», тема 12 «Когда данные не помещаются в память», страница 12.3",
    aiData:"В опыте 64 заказа с номерами от 0 до 63. У всех заказов с чётными номерами район неизвестен. В данных это обычное число 0, у него в справочнике тоже есть строка. Остальным заказам соответствуют разные коды от 1 до 32. У справочника 33 уникальных кода. Каждому коду соответствует ровно одно название.",
    scene: {parts, mount, info:"Перекос нагрузки в Spark",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В прошлом примере тысячи покупок одного магазина можно было заменить одной суммой в каждом разделе. Теперь к каждому заказу нужно добавить название района доставки. Если заранее сложить все покупки в одном районе, мы потеряем номера отдельных заказов."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from collections import Counter\n\n\ndef profile(unknown, partitions):\n    keys = [0] * unknown + list(range(1, 65 - unknown))\n    load = Counter(k % partitions for k in keys)\n    return [load[p] for p in range(partitions)]\n\n\nfor n, p in [(0, 4), (16, 4), (32, 4), (32, 8)]:\n    sizes = profile(n, p)\n    print(n, p, sizes, \"максимум\", max(sizes))\nassert profile(32, 4) == [40, 8, 8, 8]\nassert profile(32, 8) == [36, 4, 4, 4, 4, 4, 4, 4]\nfor mb in [2, 48]:\n    print(\"Справочник\", mb, \"МиБ, четыре копии\", mb * 4,\n          \"помещается в 32 МиБ на процесс\", mb <= 32)", "out": "0 4 [16, 16, 16, 16] максимум 16\n16 4 [28, 12, 12, 12] максимум 28\n32 4 [40, 8, 8, 8] максимум 40\n32 8 [36, 4, 4, 4, 4, 4, 4, 4] максимум 36\nСправочник 2 МиБ, четыре копии 8 помещается в 32 МиБ на процесс True\nСправочник 48 МиБ, четыре копии 192 помещается в 32 МиБ на процесс False"}}, glossary:{"word1": {"t": "Перекос нагрузки", "en": "Data skew", "d": "Заметная разница в объёме работы между задачами одной стадии."}, "word2": {"t": "Исполнитель", "en": "Executor", "d": "Процесс Spark, который выполняет задачи и хранит необходимые для них данные."}, "word3": {"t": "Соединение с рассылкой", "en": "Broadcast join", "d": "Поиск совпадений в локальной копии переданной таблицы."}, "word4": {"t": "Левое соединение", "en": "Left outer join", "d": "Соединение, которое сохраняет и строки левой стороны без совпадений справа."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["join.py", "Профиль ключей, два плана соединения и сверка всех строк в локальном PySpark."], ["join.txt", "Измерения Spark 4.0.3 с распределением записей и показателями обмена."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-12-3-spark-skew.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Почему одна задача отстаёт в Spark». Задание — Оставьте в модели 48 заказов с неизвестным районом и 16 обычных. Сколько строк получит самый загруженный раздел при четырёх и при восьми разделах? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как изменится самая большая часть». Сравни условия «Нет нулей» и «Копия 48 МиБ». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Почему одна задача отстаёт в Spark» есть раздел «Как отличить перекос от медленной машины». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
