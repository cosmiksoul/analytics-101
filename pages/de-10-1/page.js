(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Все заказы", "В выгрузке четыре столбца. Каждый заказ встречается один раз.", "8 192 заказа", "4 поля на заказ", "32 768 значений", "28 дней"], ["Разметка файла", "Запишем даты по порядку. Размер группы совпадёт с числом заказов за неделю.", "8 192 строки", "По 2 048 строк", "4 группы", "4 недели"], ["Что нужно аналитику", "Из номера дня и суммы получится отчёт. Номера покупателей и заказов можно опустить.", "4 поля", "Оставим d и amount", "2 поля", "Половина полей"], ["До отбора дат", "Пока в запросе нет условия по дате. В каждой группе остаётся два блока.", "4 группы", "По 2 блока", "8 блоков", "16 384 значения"], ["Первая неделя", "В первой группе нет дат начиная с восьмого. Её можно пропустить целиком.", "Даты 1–7", "Максимум 7 < 8", "Пропуск", "Минус 1 группа"], ["Правая граница", "Группы с 15 и 22 марта тоже не подходят. Осталась вторая неделя.", "Даты 15–28", "Минимум ≥ 15", "Ещё 2 пропуска", "1 группа"], ["Перестановка", "Теперь в каждой группе есть даты из всех четырёх недель. Одними границами исключить группу уже нельзя.", "Те же заказы", "Сортировка по остатку", "4 группы из 4", "16 384 значения"], ["Проверка ответа", "После точного отбора у обоих файлов совпадают и пары значений, и число их повторений.", "Два результата", "Сравним с CSV", "По 2 048 строк", "Расхождений 0"]];
  const experiment = ["Что придётся рассмотреть за одну неделю", "Сначала скройте лишние поля, затем выберите неделю. Предскажите, что изменится после перестановки дат.", ["Отбор", "Групп", "Значений"], [["Все поля", [["В файле", "4", "32 768"], ["Осталось", "4", "32 768"]], "8 192 строки", "Полный запрос требует все четыре поля во всех четырёх группах."], ["Два поля", [["В файле", "4", "32 768"], ["Осталось", "4", "16 384"]], "8 192 строки", "Датами пока не ограничились. Ответ стал уже вдвое."], ["Неделя по порядку", [["Два поля", "4", "16 384"], ["После границ", "1", "4 096"]], "2 048 строк", "Три группы можно исключить по минимуму или максимуму даты."], ["Неделя вразброс", [["Два поля", "4", "16 384"], ["После границ", "4", "16 384"]], "2 048 строк", "По 512 заказов нужной недели в каждой группе. Фильтр по строкам нужен во всех четырёх."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "10.1";
  const parts = [{"n": "01", "name": "Выгрузка", "s": [0, 1]}, {"n": "02", "name": "Поля", "s": [2, 3]}, {"n": "03", "name": "Неделя", "s": [4, 5]}, {"n": "04", "name": "Сравнение", "s": [6, 7]}];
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
  title: 'Какие части файла нужны для выбранных дат',
  hint: 'Оставьте два дня с 14 марта. Сдвиньте начало на 15-е и проверьте, сколько блоков удалось исключить.',
  controls: [
    ['from','Первый день марта',8,1,22,1],
    ['span','Сколько дней взять',7,1,7,1],
    ['cols','Столбцы в ответе','two',[['amount','Сумма'],['two','День и сумма'],['all','Все четыре']]],
    ['mixed','Перемешать даты',false]
  ],
  render(v,u){
    const fields = v.cols === 'all' ? 4 : v.cols === 'amount' ? 1 : 2;
    const needed = Math.max(2,fields), last=v.from+v.span-1;
    const groups = Array.from({length:4},()=>({min:29,max:0,count:0}));
    for(let i=0;i<8192;i++){
      const g=groups[v.mixed?(i+1)%4:Math.floor(i/2048)], d=1+Math.floor(i*28/8192);
      g.min=Math.min(g.min,d);
      g.max=Math.max(g.max,d);
      if(d>=v.from && d<=last)g.count++;
    }
    const active=[], rows=groups.reduce((t,g,i)=>{
      if(g.max>=v.from && g.min<=last) active.push(i);
      return t+g.count;
    },0);
    const blocks=active.length*needed, volume=blocks*2048;
    const grid=groups.map((g,i)=>[
      '№ '+(i+1),g.min+'–'+g.max,u.num(g.count),
      active.includes(i)?'Д, С'+(needed===4?', З, К':''):'—'
    ]);
    return {
      result: 'Групп '+active.length+' из 4 · блоков '+blocks+' · строк '+u.num(rows),
      why: (v.mixed?'В каждой группе даты с 1 по 28 марта. ':'По границам дат можно пропустить '+(4-active.length)+' из 4 групп. ')+
        (fields===1?'День нужен для отбора, хотя в ответе только сумма. ':'В каждой подходящей группе берём по '+needed+' блока. ')+
        'Объём модели равен числу значений в выбранных блоках. Д — день, С — сумма, З — заказ, К — клиент.',
      view: u.table(['Группа','Даты','Нашли','Блоки'],grid,active)+
        u.stats([['В блоках',u.num(volume),'blue'],['Значений в ответе',u.num(rows*fields),'teal']])+
        u.bars([['Весь файл',32768,'muted'],['В блоках',volume,'gold'],['В ответе',rows*fields,'teal']],32768)
    };
  },
  tests: [[{},'Групп 1 из 4 · блоков 2 · строк 2048'],[{from:14,span:2},'Групп 2 из 4 · блоков 4 · строк 585'],[{mixed:true,cols:'all'},'блоков 16 · строк 2048'],[{from:15,span:2,cols:'amount'},'Групп 1 из 4 · блоков 2']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене пропустили третью группу?", "opts": [["Её минимум равен 15", 1], ["В группе слишком много строк"], ["Убрали номер заказа"]], "why": "Запрос берёт даты строго раньше 15 марта. Число строк и набор выводимых полей не исключают даты."},
    q2: {"sec": "method", "q": "Сколько значений учитывает модель в двух блоках одной группы?", "opts": [["1 024"], ["2 048"], ["4 096", 1]], "why": "В каждом блоке по 2 048 значений. Число строк останется 2 048, даже когда полей два."},
    q3: {"sec": "code", "q": "Что произойдёт при максимуме 8 и минимуме 1?", "opts": [["Группу отбросят"], ["Группа останется кандидатом", 1], ["Пройдут все строки"]], "why": "Восьмое марта включено. Дата 1 марта не подходит, поэтому всё ещё нужен точный отбор.", "code": "max(d[0] for d in g) >= low and min(d[0] for d in g) < stop", "lang": "python"},
    q4: {"sec": "method", "q": "В ответе только сумма, но отбор идёт по дате. Какие поля обычно нужны при проверке строк?", "opts": [["Только сумма"], ["Сумма и дата", 1], ["Все четыре поля"]], "why": "Значения даты нужны для условия. Номера заказов и покупателей в вычислении не участвуют."},
    q5: {"sec": "method", "q": "Что означают 1 000 байт в таблице для второй недели?", "opts": [["Объём сетевой передачи"], ["Размер CSV за неделю"], ["Размер выбранных сжатых блоков", 1]], "why": "Сумма взята из метаданных Parquet. Её нельзя напрямую приравнять к сетевому счётчику или текстовому представлению."}
  };
  window.PAGE = {
    id:"de-10-1", short:"DE-10", title:"Что читает запрос из Parquet", where:"модуль «Дата инженерия», тема 10 «Файлы и аналитические хранилища», страница 10.1",
    aiData:"В базе магазина слишком мало заказов, чтобы увидеть разницу между группами. Возьмём отдельный синтетический экспорт за 1–28 марта. У 8 192 заказов разные номера. Кроме даты и суммы в файле есть номер покупателя. Для краткости дата записана номером дня в марте. В каждой из четырёх недель ровно 2 048 заказов, по дням они распределены почти равномерно.",
    scene: {parts, mount, info:"Чтение из Parquet", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Представьте стопку листов с заказами за март. На обложке каждой пачки указаны самая ранняя и самая поздняя даты. Если вам нужны заказы за 8–14 марта, пачку с последней датой 7 марта можно оставить закрытой. Даже когда в пачке есть подходящие заказы, для отчёта вам нужны всего две графы."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT amount\nFROM read_parquet('week.parquet')\nWHERE d = 8"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from itertools import chain\n\n# Номер дня в марте, номер заказа, сумма, номер покупателя\nrows = [(i * 28 // 8192 + 1, i + 1, 100 + i % 503, i % 700)\n        for i in range(8192)]\n\n\ndef scan(data, fields, low=1, stop=29):\n    groups = [data[i:i+2048] for i in range(0, len(data), 2048)]\n    keep = [g for g in groups\n            if max(d[0] for d in g) >= low and min(d[0] for d in g) < stop]\n    hits = sum(low <= r[0] < stop for r in chain.from_iterable(keep))\n    return len(keep), fields * sum(map(len, keep)), hits\n\n\nmixed = sorted(rows, key=lambda r: r[1] % 4)\nfor label, result in [\n    (\"Весь файл\", scan(rows, 4)),\n    (\"Два поля\", scan(rows, 2)),\n    (\"Неделя по порядку\", scan(rows, 2, 8, 15)),\n    (\"Неделя вразброс\", scan(mixed, 2, 8, 15)),\n]:\n    print(label, *result)\nassert scan(rows, 2, 8, 15) == (1, 4096, 2048)\nassert scan(mixed, 2, 8, 15) == (4, 16384, 2048)", "out": "Весь файл 4 32768 8192\nДва поля 4 16384 8192\nНеделя по порядку 1 4096 2048\nНеделя вразброс 4 16384 2048"}}, glossary:{"word1": {"t": "Группа строк", "en": "Row group", "d": "Часть строк Parquet со своим набором блоков столбцов."}, "word2": {"t": "Метаданные", "en": "Metadata", "d": "Сведения о содержимом и расположении данных в файле."}, "word3": {"t": "Проекция", "en": "Projection", "d": "Выбор или вычисление выходных столбцов."}, "word4": {"t": "Статистика группы", "en": "Row group statistics", "d": "Сводные характеристики значений столбца в группе, например минимум и максимум."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["measure.py", "Создаёт файлы в DuckDB 2.0.1, проверяет результаты и выводит планы по ключу --plans."], ["measurements.csv", "Измерения для трёх файлов и трёх вариантов запроса."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-10-1-parquet.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Что читает запрос из Parquet». Задание — Замените границы в двух последних вызовах для печати на 7 и 9. Сколько групп и значений рассмотрит модель для каждого порядка? Проверьте и число строк ответа. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что придётся рассмотреть за одну неделю». Сравни условия «Все поля» и «Неделя вразброс». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Что читает запрос из Parquet» есть раздел «Когда оценка по блокам расходится с измерением». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
