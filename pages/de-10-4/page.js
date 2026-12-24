(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Суббота", "Сохраним единственную субботнюю запись. При пересборке воскресенья к ней обращаться для записи незачем.", "Чек 0", "Файл sat", "900 ₽", "1 файл"], ["Шесть касс", "По воскресеньям даём каждой кассе отправить один чек. Пять разных сумм дают шесть записей.", "Чеки 1–6", "Файлы s1–s6", "400 ₽", "7 файлов всего"], ["Условие на утро", "При чтении за оба дня разрешены три файла. На воскресенье остаётся два.", "Лимит 3 файла", "Оставим sat", "2 новых файла", "По 3 чека"], ["Объединяем", "Укладываем первые три чека вместе, затем следующие три. Субботу не трогаем.", "80, 50, 50 и 70, 90, 60", "Две порции", "180 и 220 ₽", "400 ₽"], ["Сверяем строки", "Одинаковые суммы двух чеков могут скрыть замену одного другим. Сопоставляем номер и сумму каждой записи.", "7 пар до", "Сравнение с повторами", "7 пар после", "0 различий"], ["Публикуем", "Утренний отчёт видит прежнюю субботу и два новых воскресных файла.", "Снимок на утро", "1 + 2 файла", "7 чеков", "1 300 ₽"], ["Сохраняем историю", "Суббота общая у двух снимков. Её путь учитываем только один раз.", "7 и 3 пути", "Минус 1 общий", "9 разных путей", "Откат доступен"], ["Проверяем кандидатов", "При единственной сохранённой версии старые воскресные пути остаются за пределами списка. Модель их только показывает.", "9 путей", "Теперь нужны 3", "6 на проверку", "Удалено 0"]];
  const experiment = ["Сколько файлов останется доступно", "Выберите размер порции и состояние истории до или после окончания недельного срока. Проверьте, можно ли уложиться в три файла и сохранить оба снимка.", ["Файлы", "Число", "Что учитываем"], [["По 2, оба снимка", [["Новые", "3", "Воскресенье"], ["Текущие", "4", "Оба дня"], ["Нужны всего", "10", "Обе версии"]], "4 файла на чтение", "Шесть чеков дали три порции. Вместе с субботой это на один файл больше лимита."], ["По 3, оба снимка", [["Новые", "2", "Воскресенье"], ["Текущие", "3", "Оба дня"], ["Нужны всего", "9", "Обе версии"]], "3 файла, есть откат", "Читаем три, храним девять. Вечерний отчёт можно открыть по сохранённому номеру."], ["По 3, один снимок", [["Текущие", "3", "Оба дня"], ["Нужны всего", "3", "Одна версия"], ["К проверке", "6", "Старые чеки"]], "3 файла, нет отката", "Срок истории закончился. Чтение утреннего отчёта осталось тем же."], ["По 6, один снимок", [["Текущие", "2", "Оба дня"], ["Нужны всего", "2", "Одна версия"], ["К проверке", "6", "Старые чеки"]], "2 файла, нет отката", "Все воскресные чеки лежат вместе. Старые шесть путей по-прежнему требуют отдельной проверки."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "10.4";
  const parts = [{"n": "01", "name": "Поставка", "s": [0, 1]}, {"n": "02", "name": "Перезапись", "s": [2, 3]}, {"n": "03", "name": "Сравнение", "s": [4, 5]}, {"n": "04", "name": "История", "s": [6, 7]}];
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
  title:'Можно ли открыть новую версию отчёта',
  hint:'Оставьте три чека в файле. Подмените один равный чек другим, затем проверьте, что удерживает историю на седьмой день.',
  controls:[
    ['size','Чеков в одном файле',3,1,6,1],
    ['duplicate','Вместо чека 2 записать ещё один чек 3',false],
    ['age','Дней после замены',6,0,10,1],
    ['reader','Защитить снимок для текущего чтения',false]
  ],
  render(v,u){
    const money=[900,80,50,50,70,90,60];
    const ids=[1,v.duplicate?3:2,3,4,5,6];
    const groups=[];
    for(let i=0;i<ids.length;i+=v.size)groups.push(ids.slice(i,i+v.size));
    const diff=ids.filter((_,i)=>ids.filter(x=>x===i+1).length!==1).length;
    const valid=diff===0, keep=!valid||v.age<7||v.reader;
    const live=valid?groups.length+1:7, used=live+(valid&&keep?6:0), check=valid&&!keep?6:0;
    return {
      result:'Читаем '+live+' · храним для версий '+used+' · к проверке '+check,
      why:(!valid?'Число строк и сумма совпали. Чек 2 потерян, чек 3 удвоен. Смена версии остановлена. Новые файлы пока вне снимков.':
        (live>3?'Превышен предел в три файла. ':'Лимит чтения соблюдён. ')+(v.age<7?'Семь дней ещё не истекли.':v.reader?'Срок вышел, но читателю ещё нужен исходный снимок.':'Ссылки на старые воскресные файлы в модели закончились. Удалений нет.')),
      view:u.table(['Новый файл','Чеки','Сумма, ₽'],groups.map((group,i)=>['№ '+(i+1),group.join(', '),group.reduce((n,x)=>n+money[x],0)]))+
        u.stats([['Два дня',u.num(900+ids.reduce((n,x)=>n+money[x],0))+' ₽'],['Ключи с ошибкой',diff,diff?'red':'teal']])+
        u.stack([['Суббота',1,'blue'],['До замены',6,keep?'teal':'muted'],['После сборки',groups.length,valid?'gold':'red']]),
      tone:!valid?'bad':live>3?'warn':'ok'
    };
  },
  tests:[[{},'Читаем 3 · храним для версий 9'],[{size:2},'Читаем 4 · храним для версий 10'],[{age:7},'версий 3 · к проверке 6'],[{age:7,reader:true},'версий 9 · к проверке 0'],[{duplicate:true},'Читаем 7 · храним для версий 7']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Откуда в сцене взялось девять файлов?", "opts": [["К семи прибавили три и вычли общий", 1], ["Каждому чеку понадобилось две копии"], ["Сложили три утренних отчёта"]], "why": "Путь субботы встречается дважды. Физически это один и тот же объект."},
    q2: {"sec": "code", "q": "Зачем при проверке нужен Counter?", "opts": [["Чтобы отсортировать даты"], ["Чтобы сохранить число повторов каждой пары", 1], ["Чтобы переименовать файлы"]], "why": "Сравнение мультимножеств выявляет лишний дубль и пропажу чека. Сортировать по времени для этого не требуется.", "code": "assert content(before) == content(after)", "lang": "python"},
    q3: {"sec": "method", "q": "Если чек 2 заменить второй копией чека 3, что изменится?", "opts": [["Сумма за два дня"], ["Число строк"], ["Состав пар по номерам", 1]], "why": "Оба чека на 50 ₽. Только номер позволяет различить эти покупки в нашем наборе."},
    q4: {"sec": "method", "q": "Почему самый старый файл нельзя убирать?", "opts": [["У всех файлов один возраст"], ["На него ссылается текущий снимок", 1], ["В нём шесть чеков"]], "why": "Субботний чек по-прежнему нужен. Возраст файла не определяет наличие ссылок."},
    q5: {"sec": "method", "q": "Как проверить возможность вернуться к вечернему результату?", "opts": [["Снова прочитать прежний снимок и сверить строки", 1], ["Открыть только новый снимок"], ["Сравнить имена папок"]], "why": "Проверка нового результата нужна отдельно. Старая версия должна действительно читаться по сохранённому номеру."}
  };
  window.PAGE = {
    id:"de-10-4", short:"DE-10", title:"Мелкие файлы и история снимков", where:"модуль «Дата инженерия», тема 10 «Файлы и аналитические хранилища», страница 10.4",
    aiData:"В этом опыте кассы прислали учебные чеки на 80, 50, 50, 70, 90 и 60 ₽. Присвоим им номера 1–6. У двух покупок одинаковая сумма, но разные номера. Субботний файл с чеком номер 0 на 900 ₽ уже лежит в таблице. Перепишем только воскресенье.",
    scene: {parts, mount, info:"Файлы и история снимков", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Допустим, шесть касс прислали по чеку. Один файл на чек удобен для немедленной доставки. Утром аналитик запросит все шесть чеков, и программе придётся найти шесть объектов, прочитать их служебные сведения и добраться до сумм. На больших объёмах задержки при открытии файлов становятся заметной частью работы."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from collections import Counter\n\n# Воскресенье, шесть отдельных поступлений, включая два равных чека.\nchecks = [(i, n) for i, n in enumerate([80, 50, 50, 70, 90, 60], 1)]\n\n\ndef pack(portion, keep_old):\n    files = {\"sat\": [(0, 900)]}\n    files.update({f\"s{i}\": [row] for i, row in enumerate(checks, 1)})\n    before = set(files)\n    after = {\"sat\"}\n    for i in range(0, len(checks), portion):\n        key = f\"batch{i // portion}\"\n        files[key] = checks[i:i + portion]\n        after.add(key)\n\n    def content(paths):\n        return Counter(row for name in paths for row in files[name])\n\n    assert content(before) == content(after)\n    active = before | after if keep_old else after\n    candidates = sorted(set(files) - active)\n    return len(after), len(active), candidates\n\n\nfor portion, keep in [(2, True), (3, True), (3, False), (6, False)]:\n    now, active, unused = pack(portion, keep)\n    print(portion, \"две версии\" if keep else \"одна версия\",\n          now, active, len(unused))\n    if unused:\n        print(\"К проверке:\", *unused)\nassert pack(3, True) == (3, 9, [])\nassert len(pack(3, False)[2]) == 6", "out": "2 две версии 4 10 0\n3 две версии 3 9 0\n3 одна версия 3 3 6\nК проверке: s1 s2 s3 s4 s5 s6\n6 одна версия 2 2 6\nК проверке: s1 s2 s3 s4 s5 s6"}}, glossary:{"word1": {"t": "Уплотнение", "en": "Compaction", "d": "Перезапись строк в меньшее число файлов с сохранением содержимого."}, "word2": {"t": "Мультимножество", "en": "Multiset", "d": "Коллекция, в которой учитывается число вхождений каждого элемента."}, "word3": {"t": "Срок хранения", "en": "Retention period", "d": "Время, в течение которого поддерживается доступ к прошлым версиям."}, "word4": {"t": "Ветвь истории", "en": "Branch", "d": "Отдельная линия изменения таблицы со ссылкой на свой снимок."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["repack.py", "Объединяет шесть файлов во временной таблице PyIceberg и заново читает прежний снимок."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-10-4-compaction.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Мелкие файлы и история снимков». Задание — Добавьте проверку `pack(4, True)`. Какое число строк окажется в каждой новой порции и сколько путей понадобится сохранить? Сравните с порцией из трёх чеков. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько файлов останется доступно». Сравни условия «По 2, оба снимка» и «По 6, один снимок». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Мелкие файлы и история снимков» есть раздел «У какого отчёта укрупнение не поможет». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
