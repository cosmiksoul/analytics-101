(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Размечаем таблицу", "В каждом магазине за четыре дня появилось восемь заказов. Номера магазина 2 начинаются с девятого.", "4 магазина", "По 8 заказов", "32 заказа", "8 гранул"], ["Условие отчёта", "Из восьми заказов магазина 2 нужны первые четыре. Суммой номеров потом удобно проверить отбор.", "Магазин 2", "Дни 1–2", "9, 10, 11, 12", "Сумма 42"], ["Соседние записи", "Сначала сгруппируем записи по магазину. Четыре нужных номера уложились в одну гранулу.", "Ключ shop, d", "Номера 9–12", "Гранула 2", "4 строки"], ["Разрыв между днями", "В порядке по дате между двумя порциями магазина 2 лежат заказы других магазинов.", "Ключ d, shop", "По 2 совпадения", "Гранулы 0 и 2", "8 строк"], ["Другой отчёт", "Директор хочет сравнить магазины за второй день. Теперь нужны две записи от каждого магазина.", "День 2", "Все 4 магазина", "8 заказов", "Сумма 124"], ["Дата на втором месте", "Первая половина заказов каждого магазина включает второй день. Нужно прочитать четыре отдельных участка.", "Ключ shop, d", "По 2 совпадения", "Гранулы 0, 2, 4, 6", "16 строк"], ["Дата на первом месте", "Все заказы за один день идут подряд. Две соседние гранулы образуют один диапазон.", "Ключ d, shop", "Все 8 совпадений", "Гранулы 2 и 3", "8 строк"], ["Повторяем по расписанию", "Сорок местных отчётов дают преимущество первому порядку. Для итогового решения ещё нужны планы базы.", "40 местных и 1 общий", "Минимум гранул", "44 против 82", "Сначала магазин"]];
  const experiment = ["Сколько гранул содержат совпадения", "Поменяйте запрос. Сравните оба порядка по числу нужных гранул и числу отдельных диапазонов. В таблице приведён точный минимум для модели.", ["Первое поле", "Гранулы", "Диапазоны"], [["Магазин 2, дни 1–2", [["Магазин", "2", "1"], ["День", "0, 2", "2"]], "4 заказа", "Сначала магазин даёт одну гранулу с четырьмя заказами. При другом порядке в каждой из двух гранул подходят только два."], ["Вся сеть, день 2", [["Магазин", "0, 2, 4, 6", "4"], ["День", "2, 3", "1"]], "8 заказов", "Соседние гранулы 2 и 3 можно прочитать одним диапазоном. В первой раскладке придётся обратиться к четырём участкам."], ["Магазин 2, все дни", [["Магазин", "2, 3", "1"], ["День", "0, 2, 4, 6", "4"]], "8 заказов", "По сравнению с общим отчётом преимущество поменялось местами. Все дни одного магазина идут подряд при первом порядке."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "10.2";
  const parts = [{"n": "01", "name": "Нагрузка", "s": [0, 1]}, {"n": "02", "name": "Магазин", "s": [2, 3]}, {"n": "03", "name": "Сеть", "s": [4, 5]}, {"n": "04", "name": "Выбор", "s": [6, 7]}];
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
  title:'Как ключ расставит чеки по гранулам',
  hint:'Для магазина 2 возьмите первые два дня. Что изменится, если увеличить гранулу с четырёх до восьми строк?',
  controls:[
    ['shop','Магазин',2,0,4,1,'(0 — все)'],
    ['days','Дни','pair',[['pair','1 и 2'],['second','Только 2'],['all','1–4']]],
    ['order','Первое поле ключа','shop',[['shop','Магазин'],['day','День']]],
    ['size','Строк в грануле','4',[['2','2'],['4','4'],['8','8'],['16','16']]]
  ],
  render(v,u){
    const n=Number(v.size);
    const rows=Array.from({length:32},(_,i)=>({s:1+Math.floor(i/8),d:1+Math.floor(i/2)%4,id:i+1}));
    if(v.order==='day') rows.sort((a,b)=>a.d-b.d || a.s-b.s || a.id-b.id);
    const groups=[], chips=[];
    let matched=0,active=0,ranges=0,prev=false;
    for(let i=0;i<rows.length;i+=n){
      const chunk=rows.slice(i,i+n), found=chunk.filter(r=>(!v.shop||r.s===v.shop)&&(v.days==='all'||(v.days==='pair'?r.d<=2:r.d===2)));
      const flag=found.length>0, g=i/n;
      if(flag){active++;if(!prev)ranges++;groups.push([g,found.map(r=>r.id).join(', '),n-found.length])}
      prev=flag;
      matched+=found.length;
      chips.push([String(found.length),!flag?'muted':found.length===n?'teal':'gold','Гранула '+g+'. Все чеки '+chunk.map(x=>x.id).join(', ')]);
    }
    const excess=active*n-matched;
    return {
      result:'Гранул '+active+' · диапазонов '+ranges+' · лишних строк '+excess,
      why:'В каждой ячейке число подходящих чеков. На '+matched+' совпадений нужно минимум '+(active*n)+' строк чтения. '+(excess?'Гранулы захватили и соседние чеки.':'Все затронутые гранулы целиком подходят.'),
      view:u.strip(chips)+u.table(['№','Подходящие чеки','Лишних'],groups)+u.flow([['Строк','32'],['В гранулах',String(n*active),'gold'],['В ответе',String(matched),'teal']])
    };
  },
  tests:[[{},'Гранул 1 · диапазонов 1 · лишних строк 0'],[{order:'day'},'Гранул 2 · диапазонов 2 · лишних строк 4'],[{size:'8'},'лишних строк 4'],[{shop:0,days:'second',size:'2',order:'day'},'Гранул 4 · диапазонов 1 · лишних строк 0']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене для общей сводки хватило одного диапазона при ключе по дате?", "opts": [["У всех заказов один номер"], ["Нужные гранулы соседствуют", 1], ["Первичный ключ уникален"]], "why": "Гранулы 2 и 3 идут подряд. Номера разные, а уникальность на число диапазонов напрямую не влияет."},
    q2: {"sec": "code", "q": "Какую гранулу код сопоставит строке с индексом 11?", "opts": [["2", 1], ["3"], ["11"]], "why": "При нумерации с нуля гранула 2 содержит индексы 8–11. Гранула 3 начнётся со строки 12.", "code": "i // 4", "lang": "python"},
    q3: {"sec": "method", "q": "Гарантирует ли MergeTree единственную запись по первичному ключу?", "opts": [["Да, при пакетной вставке"], ["Да, если ключ из трёх полей"], ["Нет, повторы возможны", 1]], "why": "Ключ помогает найти строки. Размер партии и длина ключа не заменяют контроль повторов."},
    q4: {"sec": "method", "q": "В плане осталось больше гранул, чем в примере. Что проверить сначала?", "opts": [["Увеличить цену заказа"], ["Сверить границы частей и условие индекса", 1], ["Удалить соседние строки"]], "why": "Модель видит точные совпадения. Индекс использует отметки, и расположение границ влияет на его точность."},
    q5: {"sec": "method", "q": "Какой показатель из журнала показывает прочитанные строки?", "opts": [["result_rows"], ["read_bytes"], ["read_rows", 1]], "why": "Одна итоговая строка с суммой может потребовать чтения тысяч строк. Объём в байтах — ещё одна самостоятельная мера."}
  };
  window.PAGE = {
    id:"de-10-2", short:"DE-10", title:"Почему порядок строк важен в ClickHouse", where:"модуль «Дата инженерия», тема 10 «Файлы и аналитические хранилища», страница 10.2",
    aiData:"Четыре магазина работали четыре дня. В каждом магазине ежедневно оформляли по два заказа. Номера заказов присвоим сначала магазину 1, затем магазину 2 и так далее. Магазину 2 достались номера 9–16. За первый день это 9 и 10, за второй — 11 и 12.",
    scene: {parts, mount, info:"Порядок в ClickHouse", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Возьмите четыре чека одного магазина. Если они хранятся рядом, для отчёта может хватить одного чтения. Если между ними сотни чужих чеков, придётся обратиться к нескольким участкам таблицы. Сколько лишних строк попадёт в работу, зависит в том числе от того, как таблица была создана."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from itertools import groupby\nfrom operator import itemgetter\n\norders = [(shop, d, 2 * ((shop - 1) * 4 + d) - offset)\n          for shop in range(1, 5) for d in range(1, 5)\n          for offset in (1, 0)]\n\n\ndef layout(key, accept):\n    rows = sorted(orders, key=key)\n    hits = [i for i, row in enumerate(rows) if accept(*row)]\n    marks = sorted({i // 4 for i in hits})\n    # У соседних номеров разность «номер минус позиция» одинакова.\n    ranges = sum(1 for _ in groupby(enumerate(marks), lambda p: p[1] - p[0]))\n    return len(hits), marks, ranges\n\n\nqueries = [\n    (\"Магазин 2, дни 1–2\", lambda s, d, i: s == 2 and d <= 2),\n    (\"День 2\", lambda s, d, i: d == 2),\n    (\"Магазин 2\", lambda s, d, i: s == 2),\n]\nfor name, test in queries:\n    for key in [itemgetter(0, 1, 2), itemgetter(1, 0, 2)]:\n        print(name, *layout(key, test))\nassert layout(itemgetter(0, 1, 2), queries[0][1]) == (4, [2], 1)\nassert layout(itemgetter(1, 0, 2), queries[0][1]) == (4, [0, 2], 2)", "out": "Магазин 2, дни 1–2 4 [2] 1\nМагазин 2, дни 1–2 4 [0, 2] 2\nДень 2 8 [0, 2, 4, 6] 4\nДень 2 8 [2, 3] 1\nМагазин 2 8 [2, 3] 1\nМагазин 2 8 [0, 2, 4, 6] 4"}}, glossary:{"word1": {"t": "Движок таблицы", "en": "Table engine", "d": "Механизм хранения и обработки данных таблицы."}, "word2": {"t": "Ключ сортировки", "en": "Sorting key", "d": "Поля или выражения, по которым упорядочены строки внутри части."}, "word3": {"t": "Гранула", "en": "Granule", "d": "Участок строк, который движок выбирает для чтения как единое целое."}, "word4": {"t": "Разреженный индекс", "en": "Sparse index", "d": "Указатель на отдельные позиции упорядоченных данных, по которым можно сузить область поиска."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["orders.sql", "Две таблицы MergeTree для отдельной базы, четыре плана и проверка счётчиков чтения."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-10-2-mergetree.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Почему порядок строк важен в ClickHouse». Задание — В течение дня пришло пять местных запросов за дни 1–2 и двадцать общих за день 2. Повторите расчёт числа гранул для обоих порядков. Какой первым проверите на сервере? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько гранул содержат совпадения». Сравни условия «Магазин 2, дни 1–2» и «Магазин 2, все дни». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Почему порядок строк важен в ClickHouse» есть раздел «Почему нельзя обещать двукратное ускорение». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
