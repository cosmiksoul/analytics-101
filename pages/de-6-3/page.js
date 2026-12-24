(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Товар купили в воскресенье", "В позиции заказа записан постоянный код лампы. По воскресному каталогу она относится к свету.", "1017 · 8 марта", "Код 25", "Свет", "2 860 ₽"], ["Каталог обновили", "Перезапись меняет подпись товара. При повторном чтении старый заказ переедет в кабинет.", "Код 25", "SCD 1", "Кабинет", "Вся история"], ["Закрываем старую строку", "Сохраняем прежнюю категорию с известным концом действия. Полдень в этот срок не входит.", "Версия 501", "До 9 марта, 12:00", "Свет", "Правая открыта"], ["Добавляем новую", "У того же товара появляется другой ключ версии. Начало действия совпадает с концом предыдущей.", "Код 25", "С 9 марта, 12:00", "Версия 502", "Кабинет"], ["Находим первый заказ", "Воскресная покупка лежит внутри старого срока. Новая строка для неё ещё не действует.", "8 марта, 16:54:49", "Сравнить сроки", "501 · Свет", "1 совпадение"], ["Проверяем границу", "Покупка ровно в полдень подходит ко второй версии. Старую исключает строгое сравнение.", "9 марта, 12:00:00", "Начало включено", "502 · Кабинет", "1 совпадение"], ["Считаем следующую", "Через минуту действует та же версия. В кабинете уже две позиции.", "9 марта, 12:01:00", "Добавить лампу", "502 · Кабинет", "5 720 ₽"], ["Сверяем итог", "Три исходные позиции получили по одной версии. Разбивка изменилась, общий итог сохранился.", "2 860 ₽", "Плюс 5 720 ₽", "8 580 ₽", "3 позиции"]];
  const experiment = ["Кто получит продажу в 12:00:00", "Меняйте срок одной версии. Сначала предскажите число совпадений, затем посмотрите, как изменится общая сумма при обычном внутреннем соединении.", ["Покупка", "Номер версии", "Совпадений"], [["Стык в полдень", [["Воскресенье", "501", "1"], ["12:00:00", "502", "1"], ["12:01:00", "502", "1"]], "8 580 ₽", "501 заканчивается в 12:00:00. В тот же момент начинается 502. Продажа на границе учтена один раз."], ["502 с 12:00:01", [["Воскресенье", "501", "1"], ["12:00:00", "—", "0"], ["12:01:00", "502", "1"]], "5 720 ₽", "Промежуток в одну секунду лишил продажу категории. Внутреннее соединение потеряет 2 860 ₽."], ["501 до 12:00:01", [["Воскресенье", "501", "1"], ["12:00:00", "501 и 502", "2"], ["12:01:00", "502", "1"]], "11 440 ₽", "Продление старой версии при начале новой в полдень добавило лишнюю лампу."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "6.3";
  const parts = [{"n": "01", "name": "Каталог", "s": [0, 1]}, {"n": "02", "name": "Версии", "s": [2, 3]}, {"n": "03", "name": "Покупки", "s": [4, 5]}, {"n": "04", "name": "Контроль", "s": [6, 7]}];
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
 title:"К какому отделу относится лампа",
 hint:"Расставьте две границы около полудня. Сначала найдите покупку без категории, затем добейтесь двух совпадений.",
 controls:[
  ["end","Конец версии 501",0,-60,60,5,"с"],
  ["begin","Начало версии 502",0,-60,60,5,"с"],
  ["buy","Оформление покупки",0,-60,60,5,"с"]
 ],
 render(v,u){
  const fmt=s=>new Date(43200000+s*1000).toISOString().slice(11,19);
  const picked=[v.buy<v.end,v.buy>=v.begin],count=picked.filter(Boolean).length;
  const gap=v.begin-v.end;
  const chart=(h,l,r,col)=>'<div style="position:relative;display:flex;align-items:center;height:32px;margin:4px 0"><b style="width:40px;font-size:.8rem">'+h+'</b><div style="position:relative;flex:1;height:13px;background:var(--line);border-radius:3px"><i style="position:absolute;left:'+l+'%;width:'+(r-l)+'%;height:100%;background:'+col+';border-radius:3px"></i><i style="position:absolute;top:-5px;left:'+((v.buy+75)/1.5)+'%;transform:translateX(-50%);width:3px;height:23px;background:var(--ink)"></i></div></div>';
  return {result:"Совпадений у покупки "+count+" · в сумме "+u.num(count*2860)+" ₽",
   why:"Метка на обеих полосах показывает покупку в "+fmt(v.buy)+". "+(gap>0?"Между версиями разрыв "+gap+" с.":gap<0?"Обе категории одновременно действуют "+(-gap)+" с.":"Сроки стыкуются без разрыва.")+" "+(count===1?(picked[0]?"Сработала версия 501.":"Сработала версия 502."):count?"Внутреннее соединение удвоит 2 860 ₽.":"Внутреннее соединение потеряет покупку."),
   tone:count!==1?"bad":gap?"warn":"ok",
   view:chart("501",0,(v.end+75)/1.5,"#b67518")+chart("502",(v.begin+75)/1.5,100,"#298b84")+
    u.table(["Отдел","Срок","Подходит"],[["Свет","до "+fmt(v.end),picked[0]?"Да":"Нет"],["Кабинет","с "+fmt(v.begin),picked[1]?"Да":"Нет"]],picked.flatMap((yes,i)=>yes?[i]:[]))};
 },
 tests:[[{},"1 · в сумме 2860"],[{begin:20,buy:10},"0 · в сумме 0"],[{end:20,buy:10},"2 · в сумме 5720"],[{end:20,buy:20},"1 · в сумме 2860"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Куда попала лампа, купленная в полдень при корректном стыке?", "opts": [["В обе категории"], ["В свет"], ["В кабинет", 1]], "why": "Вторая строка уже действует, конец первой исключён. Двух совпадений быть не должно."},
    q2: {"sec": "code", "q": "Какое значение вернёт подсчёт по покупке без версии?", "opts": [["0", 1], ["1"], ["2"]], "why": "В строке левого соединения ключ пуст, а COUNT поля пропускает пустые значения. COUNT(*) дал бы единицу.", "code": "count(h.version)", "lang": "python"},
    q3: {"sec": "method", "q": "Зачем хранить код 25 наряду с 501 и 502?", "opts": [["Для расчёта цены"], ["Чтобы связать состояния одного товара", 1], ["Чтобы заменить время продажи"]], "why": "Внутренний ключ отличает версии, постоянный код связывает их. Момент покупки и цена задаются отдельно."},
    q4: {"sec": "method", "q": "О чём говорит совпадение итогов по магазину?", "opts": [["Категории выбраны верно"], ["Разрывов точно нет"], ["Суммы совпали на выбранном входе", 1]], "why": "Можно переставить категории местами и получить тот же итог. Ошибка без продаж останется незаметной."},
    q5: {"sec": "method", "q": "В среду узнали об изменении с понедельника. Что проверить для отчёта по сроку действия?", "opts": [["Покупки начиная с понедельника", 1], ["Только загрузку среды"], ["Только будущие покупки"]], "why": "День получения сведений отличается от даты начала действия. У старых позиций могли сохраниться прежние ссылки."}
  };
  window.PAGE = {
    id:"de-6-3", short:"DE-06", title:"Какая категория была у товара в день покупки", where:"модуль «Дата инженерия», тема 06 «Хранилище и история заказов», страница 6.3",
    aiData:"В учебной базе лампа с кодом 25 куплена 8 марта в 16:54:49 в заказе 1017. Отнесём позицию к категории по времени создания заказа. Добавим две вымышленные покупки такого же товара 9 марта в 12:00:00 и 12:01:00. Цена каждой лампы — 2 860 ₽. Это упражнение о составе корзины, поэтому берём позиции при оформлении вне зависимости от последующей отмены.",
    scene: {parts, mount, info:"История категорий", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Менеджер собирается перестроить отделы. Ему хочется увидеть прошлые покупки в сегодняшних категориях и прикинуть спрос на товары для кабинета. Руководитель отдела света проверяет свой отчёт за прошлую неделю и хочет сохранить состав отдела, который действовал тогда. Одна строка с текущей категорией поможет только первому из них."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\ncreate table buys(id integer primary key, pid int, ts text, amount int);\ninsert into buys values\n (1017,25,'2026-03-08 16:54:49',2860),\n (2001,25,'2026-03-09 12:00:00',2860),\n (2002,25,'2026-03-09 12:01:00',2860);\ncreate table current_product(pid int primary key, category text);\ninsert into current_product values(25,'light');\nupdate current_product set category='office' where pid=25;\ncreate table history(version integer primary key, pid int,\n category text, start_at text, end_at text);\n\"\"\")\nprint(db.execute(\"\"\"select category,sum(amount) from buys\n    join current_product using(pid) group by category\"\"\").fetchall())\n\ndef check(old_end, new_start):\n    db.execute(\"delete from history\")\n    db.executemany(\"insert into history values (?,?,?,?,?)\", [\n        (501,25,\"light\",\"2026-03-01 00:00:00\",old_end),\n        (502,25,\"office\",new_start,None)])\n    rows = db.execute(\"\"\"\n        select b.id, count(h.version), group_concat(h.version)\n        from buys b left join history h\n          on b.pid=h.pid and b.ts>=h.start_at\n          and (b.ts<h.end_at or h.end_at is null)\n        group by b.id order by b.id\n    \"\"\").fetchall()\n    print(rows)\n    return [r[1] for r in rows]\n\nnoon = \"2026-03-09 12:00:00\"\nlater = \"2026-03-09 12:00:01\"\nassert check(noon, noon) == [1, 1, 1]\nassert check(noon, later) == [1, 0, 1]\nassert check(later, noon) == [1, 2, 1]", "out": "[('office', 8580)]\n[(1017, 1, '501'), (2001, 1, '502'), (2002, 1, '502')]\n[(1017, 1, '501'), (2001, 0, None), (2002, 1, '502')]\n[(1017, 1, '501'), (2001, 2, '501,502'), (2002, 1, '502')]"}}, glossary:{"word1": {"t": "Медленно меняющееся измерение", "en": "Slowly changing dimension", "d": "Справочник, у которого отдельные свойства могут меняться со временем."}, "word2": {"t": "Бизнес-ключ", "en": "Business key", "d": "Идентификатор объекта в предметной области."}, "word3": {"t": "Суррогатный ключ", "en": "Surrogate key", "d": "Внутренний идентификатор строки, который назначает система хранения."}, "word4": {"t": "Полуоткрытый интервал", "en": "Half-open interval", "d": "Промежуток, включающий одну границу и исключающий другую."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["periods.sql", "Полуоткрытые диапазоны PostgreSQL 17"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-6-3-product-history.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Какая категория была у товара в день покупки». Задание — Обе границы перенесли с полудня на 12:01:00 без разрыва. Выпишите версии трёх покупок и суммы отделов. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кто получит продажу в 12:00:00». Сравни условия «Стык в полдень» и «501 до 12:00:01». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Какая категория была у товара в день покупки» есть раздел «Что не поймает проверка по продажам». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
