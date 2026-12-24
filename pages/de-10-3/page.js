(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Начало месяца", "Для отчёта пока есть две строки. По каждой дате известна одна сумма.", "7 и 8 марта", "Файлы a и b", "900 + 4 900", "5 800 ₽"], ["Запрос аналитика", "Каталог привёл читателя к первым метаданным. Для всего расчёта читатель сохранил номер снимка.", "Каталог", "Метаданные v1", "Снимок 1", "Два файла"], ["Поздняя оплата", "Изменился срез по заказам 8 марта. Добавилась оплата заказа 1068.", "4 900 ₽", "Плюс 4 460 ₽", "Файл c", "9 360 ₽"], ["Запись прервалась", "Новый файл можно найти в папке. Из текущей версии к нему пока нет пути.", "Файлы a, b, c", "Снимок 1", "Только a и b", "5 800 ₽"], ["Новый снимок", "Для воскресенья подготовлен новый манифест. Субботнюю ссылку оставляем.", "Файлы a и c", "Манифесты m7 и m8b", "Снимок 2 готов", "Пока не виден"], ["Фиксация", "Каталог принял смену ссылки. Следующий читатель найдёт уже второй снимок.", "Метаданные v1", "Смена ссылки", "Метаданные v2", "10 260 ₽"], ["Старый запрос", "Первый аналитик продолжает расчёт со своим номером снимка. Воскресенье у него ещё прежнее.", "Снимок 1", "Манифесты m7 и m8", "Файлы a и b", "5 800 ₽"], ["Новое имя", "Меняем подпись поля в схеме. Идентификатор суммы сохранился и данные остались прежними.", "amount", "Поле 2", "paid_rub", "10 260 ₽"]];
  const experiment = ["В какой момент начинается чтение", "Остановите запись до фиксации или выберите снимок после неё. Сравните воскресенье и итог после смены имени поля.", ["Дата", "Файл", "Сумма, ₽"], [["До фиксации", [["7 марта", "a", "900"], ["8 марта", "b", "4 900"]], "5 800 ₽", "Файл c уже записан, но текущий снимок к нему ещё не обращается."], ["Прежний снимок", [["7 марта", "a · снимок 1", "900"], ["8 марта", "b · снимок 1", "4 900"]], "5 800 ₽", "Даже после публикации читатель с зафиксированным номером 1 получит прежние значения."], ["Новый снимок", [["7 марта", "a · снимок 2", "900"], ["8 марта", "c · снимок 2", "9 360"]], "10 260 ₽", "Новая сумма воскресенья заменила прежнюю. Разница точно равна оплате заказа 1068."], ["После переименования", [["7 марта", "a · paid_rub", "900"], ["8 марта", "c · paid_rub", "9 360"]], "10 260 ₽", "У поля 2 изменилось только имя. Вторая версия данных по-прежнему состоит из файлов a и c."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "10.3";
  const parts = [{"n": "01", "name": "До записи", "s": [0, 1]}, {"n": "02", "name": "Загрузка", "s": [2, 3]}, {"n": "03", "name": "Публикация", "s": [4, 5]}, {"n": "04", "name": "Чтение", "s": [6, 7]}];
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
  title:'Чьи исправления видит читатель',
  hint:'Добавьте к субботе 200 ₽. Перейдите от первой попытки к повтору и проверьте, чья правка могла потеряться.',
  controls:[
    ['phase','Публикация воскресенья','first',[['ready','Файл готов'],['first','Первая попытка'],['retry','После сверки']]],
    ['add','Доплата за субботу',0,0,400,100,'₽'],
    ['read','Как читать','latest',[['latest','По каталогу'],['old','Исходный снимок'],['all','Вся папка']]],
    ['rename','Назвать поле paid_rub в текущей схеме',false]
  ],
  render(v,u){
    const race=v.add>0;
    const posted=v.phase==='retry'||(v.phase==='first'&&!race);
    const active=[race?'d':'a',posted?'c':'b'];
    const files={a:[7,900],b:[8,4900],c:[8,9360]};
    if(race)files.d=[7,900+v.add];
    const picked=v.read==='all'?Object.keys(files):v.read==='old'?['a','b']:active;
    const sum=keys=>keys.reduce((s,k)=>s+files[k][1],0);
    const name=v.read==='all'?'Вне схемы':v.read==='old'||!v.rename?'amount':'paid_rub';
    const skip=v.phase==='first'&&race;
    const caption=skip?'Конфликт версий':posted?'Правка принята':'Ещё не принято';
    return {
      result:'Прочитано '+u.num(sum(picked))+' ₽ · в каталоге '+u.num(sum(active))+' ₽',
      why:(skip?'Субботу успели обновить первой. Первая попытка заменить воскресенье остановлена. ':posted?'Воскресенье опубликовано. ':'Новый файл пока не входит в снимок. ')+
       (v.read==='all'?'При прямом чтении папки повторно учтено '+u.num(sum(picked)-sum(active))+' ₽.':v.read==='old'?'Первый читатель продолжает со старой схемой и прежними файлами.':'У читателя ровно один файл на день.'),
      view:u.flow([['Исходно','a, b'],['Каталог',active.join(', '),skip?'gold':'teal'],['Чтение',picked.join(', '),v.read==='all'?'red':'blue']])+
       u.table(['Файл','Март','Сумма','В чтении'],Object.entries(files).map(([k,[d,s]])=>[k,d,u.num(s)+' ₽',picked.includes(k)?'Да':'—']),picked.map(k=>Object.keys(files).indexOf(k)))+
       u.stats([['Воскресенье',caption],['Поле суммы',name]]),
      tone:v.read==='all'?'bad':skip?'warn':'ok'
    };
  },
  tests:[[{},'Прочитано 10260 ₽'],[{add:200},'Прочитано 6000 ₽'],[{add:200,phase:'retry'},'Прочитано 10460 ₽'],[{add:200,read:'old'},'Прочитано 5800 ₽'],[{add:200,read:'all'},'Прочитано 16260 ₽']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене файл c сначала не повлиял на сумму?", "opts": [["Его размер меньше остальных"], ["Он не входил в текущий снимок", 1], ["Он лежал в другом каталоге"]], "why": "Новый файл уже в папке. Пока видимый снимок ссылается на a и b, размер и имя нового файла ничего не меняют."},
    q2: {"sec": "code", "q": "Что запомнил первый запрос?", "opts": [["Номер снимка 1", 1], ["Ссылку на всегда актуальный номер"], ["Сумму двух дней"]], "why": "Присваивание сохранило число. Позднее значение current сменится, reader останется равен 1.", "code": "reader = current", "lang": "python"},
    q3: {"sec": "method", "q": "К чему приводит чтение всех файлов a, b и c?", "opts": [["К 10 260 ₽"], ["К 5 800 ₽"], ["К 15 160 ₽", 1]], "why": "В сумму войдут две версии воскресенья. Ни один из согласованных снимков такого итога не даёт."},
    q4: {"sec": "method", "q": "Что сохраняется при переименовании столбца?", "opts": [["Работоспособность любого старого SQL"], ["Идентификатор поля", 1], ["Всегда прежнее имя в текущей схеме"]], "why": "Идентификатор 2 сохраняет связь со значениями. Запросы по старому имени могут потребовать изменений."},
    q5: {"sec": "method", "q": "Как воспроизвести отчёт по двум независимо меняющимся таблицам?", "opts": [["Хранить только номер первой"], ["Взять последнюю версию каждой"], ["Записать оба номера и обеспечить хранение", 1]], "why": "Одна ссылка не закрепляет вторую таблицу. Сохранённые номера пригодны, пока доступна история обоих входов."}
  };
  window.PAGE = {
    id:"de-10-3", short:"DE-10", title:"От папки с файлами к таблице Iceberg", where:"модуль «Дата инженерия», тема 10 «Файлы и аналитические хранилища», страница 10.3",
    aiData:"Упростим месячный отчёт до двух заполненных дней. За 7 марта магазин показал 900 ₽. Эту строку добавили для опыта, она останется неизменной. Сумма оплат за заказы 8 марта на начало следующего дня составила 4 900 ₽. В файле `a` лежит суббота, в файле `b` воскресенье. Вместе получается 5 800 ₽.",
    scene: {parts, mount, info:"Снимки таблицы Iceberg", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Предположим, скрипт выгружает отдельный файл на каждый день. Чтобы исправить воскресенье, он пишет рядом ещё один файл с воскресными заказами. Читатель, который берёт все файлы из папки, рискует дважды посчитать часть оплат. Если сначала убрать старый файл, до завершения записи в отчёте будет недоставать целого дня."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "# Каждая запись хранит значения полей 1 (день) и 2 (сумма).\nfiles = {\"a\": [{1: 7, 2: 900}], \"b\": [{1: 8, 2: 4900}]}\nmanifests = {\"m7\": [\"a\"], \"m8\": [\"b\"]}\nsnapshots = {1: [\"m7\", \"m8\"]}\ncurrent = 1\nfields = {\"day\": 1, \"amount\": 2}\n\n\ndef report(snapshot, column):\n    return sum(row[fields[column]]\n               for m in snapshots[snapshot]\n               for name in manifests[m] for row in files[name])\n\n\nreader = current\nfiles[\"c\"] = [{1: 8, 2: 9360}]\nprint(\"До фиксации\", report(current, \"amount\"))\nassert report(current, \"amount\") == 5800\nmanifests[\"m8b\"] = [\"c\"]\nsnapshots[2] = [\"m7\", \"m8b\"]\ncurrent = 2\nfields[\"paid_rub\"] = fields.pop(\"amount\")\nprint(\"Старый читатель\", report(reader, \"paid_rub\"))\nprint(\"Новый читатель\", report(current, \"paid_rub\"))\nassert (report(reader, \"paid_rub\"), report(current, \"paid_rub\")) == (5800, 10260)", "out": "До фиксации 5800\nСтарый читатель 5800\nНовый читатель 10260"}}, glossary:{"word1": {"t": "Снимок", "en": "Snapshot", "d": "Согласованное состояние данных таблицы с собственным идентификатором."}, "word2": {"t": "Манифест", "en": "Manifest", "d": "Файл с описанием файлов данных или удалений и их статуса."}, "word3": {"t": "Каталог", "en": "Catalog", "d": "Служба, которая по имени таблицы позволяет найти её актуальные метаданные."}, "word4": {"t": "Атомарное обновление", "en": "Atomic update", "d": "Изменение, у которого снаружи видны только состояния до и после успешной операции."}, "word5": {"t": "Идентификатор поля", "en": "Field ID", "d": "Внутренний номер, который позволяет узнать столбец после смены имени."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["versions.py", "Создаёт временную таблицу PyIceberg, исправляет день, переименовывает столбец и читает два снимка."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-10-3-iceberg.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «От папки с файлами к таблице Iceberg». Задание — В первой программе создайте третий снимок для воскресенья с суммой 6 500 ₽ после отмены заказа 1017. Сохраните субботу и все прежние файлы. Сколько покажет чтение каждой версии? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «В какой момент начинается чтение». Сравни условия «До фиксации» и «После переименования». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «От папки с файлами к таблице Iceberg» есть раздел «На что не распространяется согласованность». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
