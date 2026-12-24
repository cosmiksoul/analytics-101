(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["На входе", "Служба прислала сумму цифрами и тестовый адрес. В общей диагностике адрес не нужен.", "Файл r41", "Читаем сумму", "4460", "Есть число"], ["Временная копия", "Сырые строки могут попасть в промежуточную таблицу. У неё отдельный доступ.", "Файл", "Рабочая таблица", "Адрес ещё там", "Копия 1"], ["Сдвиг поля", "Во второй поставке в сумме оказался адрес. Проверка типа остановила обработку строки.", "Файл r42", "int(amount)", "ValueError", "Сбой"], ["Плохая диагностика", "Вывод полного исключения может повторить адрес внутри сообщения. Удаление поля email уже не поможет.", "Исключение", "Полный текст", "Адрес в логе", "Копия 2"], ["Выбор категории", "Оставляем три поля, которые определили заранее. Значение суммы в них не переносим.", "r42", "Проверка суммы", "invalid_amount", "3 поля"], ["Чтение дежурным", "По номеру запуска специалист найдёт нужную поставку. Повторять её без исправления рано.", "r42", "Неверная сумма", "Проверить вход", "Есть решение"], ["Тест ошибки", "В готовом тексте ищем контрольную строку и сверяем ключи записи.", "2 сообщения", "Поиск маркера", "0 совпадений", "Тест прошёл"], ["Другие выходы", "Успешный тест журнала ничего не сказал о рабочей таблице. Её проверяет владелец загрузки.", "Таблица", "Контроль копий", "Отдельный тест", "Ещё 1 проверка"]];
  const experiment = ["Где появится адрес", "Сравните три правила подготовки сообщения. У плохой строки адрес есть и в поле суммы.", ["Канал", "Содержимое"], [["Полная запись", [["Успех", "Адрес в строке"], ["Ошибка", "Адрес в строке"], ["Решение", "Есть детали"]], "Два сообщения с маркером", "Обе строки содержат исходный адрес."], ["Убрать email", [["Успех", "Только код"], ["Ошибка", "Текст исключения"], ["Решение", "Есть детали"]], "Одна ошибка с маркером", "Адрес попал во второе поле. Копирование текста исключения вернуло его в журнал."], ["Три поля", [["Успех", "Код ok"], ["Ошибка", "Код invalid_amount"], ["Решение", "Проверить вход"]], "Маркер не найден", "Номер запуска и категория ошибки достаточны для первого действия."], ["Молчание", [["Успех", "Нет записи"], ["Ошибка", "Нет записи"], ["Решение", "Неизвестно"]], "Нет диагностики", "Поиск адреса ничего не обнаружит. Проверка числа событий выявит потерю сообщений."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "13.2";
  const parts = [{"n": "01", "name": "Событие", "s": [0, 1]}, {"n": "02", "name": "Ошибка", "s": [2, 3]}, {"n": "03", "name": "Запись", "s": [4, 5]}, {"n": "04", "name": "Контроль", "s": [6, 7]}];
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
const workshop={
title:'Найдите адрес в журнале',hint:'Обработайте одну попытку. Во всех входных строках email заполнен вымышленным маркером.',
controls:[['mode','Что записывать','drop',[['drop','Всё, кроме email'],['allow','Три поля'],['silent','Ничего']]],['bad','Адрес оказался в сумме',true],['note','В комментарии тоже есть адрес',false],['trace','Вывести отдельно текст ошибки',true]],
render(v,u){
 const m='marker@example.invalid',amount=v.bad?m:'4460',input={email:m,amount,...(v.note?{comment:m}:{})};
 const event={run:v.bad?'r42':'r41',stage:'amount',result:v.bad?'invalid_amount':'ok'};
 const log=[]; if(v.mode!=='silent'){if(v.mode==='drop'){const {email,...rest}=input;Object.assign(event,rest)}log.push(JSON.stringify(event))}
 if(v.trace&&v.bad)log.push("ValueError: '"+amount+"'");
 const n=log.join('\n').split(m).length-1,ok=!n&&v.mode==='allow';
 return {view:u.code('Вход\n'+JSON.stringify(input,null,2))+u.code('Выход\n'+(log.join('\n')||'∅'))+u.stats([['Строк на выходе',log.length],['Ключей в JSON',v.mode==='silent'?0:Object.keys(event).length],['Вхождений адреса',n,n?'red':'teal']]),
 result:'Число вхождений — '+n+(ok?' · три поля':v.mode==='silent'?' · нет события':v.mode==='drop'?' · есть лишние поля':' · лишний вывод'),
 why:n?'Маркер попал в '+[v.mode==='drop'&&v.bad&&'сумму',v.mode==='drop'&&v.note&&'комментарий',v.trace&&v.bad&&'отдельную строку об ошибке'].filter(Boolean).join(', ')+'. Проверьте каждый выход.':v.mode==='silent'?'Проверка провалена. По пустому журналу нельзя установить исход попытки.':v.mode==='drop'?'Вместе с кодом записали сумму. Проверьте вариант с комментарием.':v.trace?'Сейчас ошибка не возникла. Проверьте, что произойдёт при неверной сумме.':'Дежурный видит номер попытки, место и результат. В этой проверке адрес остался во входной строке.',
 tone:n?'bad':ok&& !v.trace?'ok':'warn'}
},tests:[[{},'2'],[{note:true},'3'],[{mode:'allow'},'1'],[{mode:'allow',trace:false},'0 · три поля'],[{mode:'silent',trace:false},'нет события']]};
  const questions = {
    q1: {"sec": "idea", "q": "Как адрес вернулся в журнал после удаления email?", "opts": [["Через поле суммы и текст ошибки", 1], ["Из даты запуска"], ["Из кода ok"]], "why": "Значение попало в другой столбец. Ожидаемую ошибку надо обработать и на аварийном пути."},
    q2: {"sec": "code", "q": "Что произойдёт при добавлении phone во вход?", "opts": [["Поле обязательно появится в отчёте"], ["Набор полей сообщения останется прежним", 1], ["Добавится ещё одно событие"]], "why": "Программа создаёт запись из своих значений и не копирует входной словарь.", "code": "event = {\"run\": run, \"stage\": \"amount\", \"result\": result}", "lang": "python"},
    q3: {"sec": "method", "q": "Почему одного поиска маркера мало?", "opts": [["Он меняет журнал"], ["Он пропускает числа"], ["Пустой журнал тоже пройдёт", 1]], "why": "Требуются проверки наличия и состава ожидаемых сообщений."},
    q4: {"sec": "method", "q": "Что передать дежурному для первого решения?", "opts": [["Номер запуска и причину", 1], ["Дамп окружения"], ["Полный адрес подключения"]], "why": "По номеру можно найти поставку, по причине выбрать действие."},
    q5: {"sec": "method", "q": "Как проверить временную таблицу?", "opts": [["Проверить только витрину"], ["Проверить её поля, доступ и срок отдельно", 1], ["Проверить цвет предупреждения"]], "why": "Содержимое каждой копии зависит от того, где и как её сделали."}
  };
  window.PAGE = {
    id:"de-13-2", short:"DE-13", title:"Что попадает в файлы и журналы", where:"модуль «Дата инженерия», тема 13 «Доступ, хранение и восстановление», страница 13.2",
    aiData:"Для опыта дадим двум вымышленным оплатам адрес `marker@example.invalid`. У первой сумма записана цифрами. У второй в поле суммы по ошибке оказался тот же адрес. Такая ошибка правдоподобна, если входной файл разделили по запятым без учёта кавычек. Поля сдвинулись, названия столбцов остались прежними.",
    scene: {parts, mount, info:"Диагностика без лишних данных", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Дежурный собирается ответить на три вопроса. Какой запуск пострадал? В каком месте остановилась обработка? Есть ли смысл повторить её прямо сейчас? От ответов зависит, позвонит он поставщику выгрузки или просто дождётся следующей попытки."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "TEXT", "lang": "text", "code": "06:03 ошибка оплаты\n06:04 готово"}, "sample2": {"title": "TEXT", "lang": "text", "code": "06:03 r42 amount  invalid_amount\n06:04 r41 publish ok"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import io\nimport json\nimport logging\n\nmarker = \"marker@example.invalid\"\nstream = io.StringIO()\nlogger = logging.getLogger(\"course.payment\")\nlogger.setLevel(logging.INFO)\nlogger.propagate = False\nlogger.addHandler(logging.StreamHandler(stream))\n\nfor run, row in [(\"r41\", {\"email\": marker, \"amount\": \"4460\"}),\n                 (\"r42\", {\"email\": marker, \"amount\": marker})]:\n    try:\n        int(row[\"amount\"])\n    except (TypeError, ValueError):\n        result = \"invalid_amount\"\n    else:\n        result = \"ok\"\n    event = {\"run\": run, \"stage\": \"amount\", \"result\": result}\n    logger.info(\"%s\", json.dumps(event))\n\ntext = stream.getvalue()\nevents = [json.loads(line) for line in text.splitlines()]\nassert marker not in text\nassert all(set(e) == {\"run\", \"stage\", \"result\"} for e in events)\nassert [(e[\"run\"], e[\"result\"]) for e in events] == [\n    (\"r41\", \"ok\"), (\"r42\", \"invalid_amount\")]\nprint(text, end=\"\")", "out": "{\"run\": \"r41\", \"stage\": \"amount\", \"result\": \"ok\"}\n{\"run\": \"r42\", \"stage\": \"amount\", \"result\": \"invalid_amount\"}"}}, glossary:{"word1": {"t": "Идентификатор запуска", "en": "run ID", "d": "Значение для связи событий одной попытки обработки."}, "word2": {"t": "Структурированный журнал", "en": "structured log", "d": "Сообщения в согласованном формате с полями для поиска и сравнения."}, "word3": {"t": "Исключение", "en": "exception", "d": "Сигнал программы о ситуации, которую нельзя обработать обычным ходом выполнения."}, "word4": {"t": "Маркер", "en": "marker", "d": "Контрольная строка для обнаружения нежелательного переноса данных."}, "word5": {"t": "Секрет", "en": "secret", "d": "Значение, которое должно оставаться доступным только уполномоченным получателям."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["audit.csv", "Получатели и проверки четырёх копий"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-13-2-safe-logs.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Что попадает в файлы и журналы». Задание — Добавьте третье событие r43 без поля amount и с новым полем phone, содержащим тот же маркер. Как отличить пропущенную сумму от неподходящего формата и не раскрыть phone? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Где появится адрес». Сравни условия «Полная запись» и «Молчание». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Что попадает в файлы и журналы» есть раздел «Что не докажет поиск маркера». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
