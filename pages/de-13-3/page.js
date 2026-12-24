(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Одна запись", "В начале 8 марта в четырёх местах есть один и тот же учебный код. У копий разные владельцы.", "8 марта", "Загрузка", "4 копии", "Старт"], ["Источник изменился", "Код убрали из исходной таблицы. Независимые копии остались прежними.", "Главная таблица", "Запись убрана", "4 места проверки", "След остался"], ["Короткий срок", "Двое суток с начала 8 марта истекут ровно в полночь десятого.", "Временная таблица", "+ 2 суток", "10 марта", "Первая дата"], ["Исключение", "Семь суток истекут 15 марта, но решение по выгрузке отложено до разбора.", "Выгрузка", "+ 7 суток", "15 марта", "Есть пауза"], ["Контрольный день", "У двух объектов срок наступил. Только один из них можно отправить на обычную проверку.", "16 марта", "2 срока прошли", "1 исключение", "1 кандидат"], ["Снимок", "Он ещё укладывается в срок. Если его восстановить, исходная строка появится снова.", "8 марта", "+ 14 суток", "22 марта", "Есть копия"], ["Резерв", "Тридцать суток отсчитываются через границу месяца. Отмечаем ответственного за восстановление.", "8 марта", "+ 30 суток", "7 апреля", "Резерв"], ["Перед выдачей", "Восстановленную копию сверяют с более поздними ограничениями до открытия доступа.", "Старая версия", "Повторная проверка", "Решение владельца", "Сверить"]];
  const experiment = ["Кому передать работу", "Меняйте контрольную дату. Исключение по выгрузке продолжает действовать до явного решения. Все даты даны на начало дня по UTC.", ["Объект", "Статус"], [["9 марта", [["Таблица", "В сроке"], ["Выгрузка", "В сроке"], ["Снимок", "В сроке"], ["Резерв", "В сроке"]], "Нет кандидатов", "С первой даты прошли одни сутки. Раньше всех наступит срок временной таблицы."], ["10 марта", [["Таблица", "Кандидат"], ["Выгрузка", "В сроке"], ["Снимок", "В сроке"], ["Резерв", "В сроке"]], "1 кандидат", "На самой границе временная таблица уже попала в список."], ["16 марта", [["Таблица", "Кандидат"], ["Выгрузка", "Исключение"], ["Снимок", "В сроке"], ["Резерв", "В сроке"]], "1 кандидат и 1 исключение", "Две даты прошли, но по выгрузке решение отложено."], ["7 апреля", [["Таблица", "Кандидат"], ["Выгрузка", "Исключение"], ["Снимок", "Кандидат"], ["Резерв", "Кандидат"]], "3 кандидата и 1 исключение", "Резерв тоже достиг срока. Если отметку не пересмотрели, исключение остаётся отдельным вопросом."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "13.3";
  const parts = [{"n": "01", "name": "След", "s": [0, 1]}, {"n": "02", "name": "Правило", "s": [2, 3]}, {"n": "03", "name": "Срок", "s": [4, 5]}, {"n": "04", "name": "Возврат", "s": [6, 7]}];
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
title:'Разберите очередь на дату проверки',hint:'Календарь на 00:00 UTC. Отсчитываем дни от 8 марта 2026 года. Каждая настройка задаёт отдельный возможный исход проверки.',
controls:[['day','Суток с создания',8,0,33,1,'сут.'],['release','Владелец снял исключение',false],['done','Инженер подтвердил очистку после срока',false]],
render(v,u){
 const date=n=>n<=23?(8+n)+' марта':(n-23)+' апреля';
 let due=0,hold=0,closed=0,late=[];
 const rows=[['Таблица',2],['Выгрузка',7],['Снимок',14],['Резерв',30]].map(([name,n],k)=>{
 let state='Ещё '+(n-v.day)+' сут.';
 if(v.day>=n){
 if(k===0&&v.done){closed++;state='Подтверждено'}
 else if(k===1&&!v.release){hold++;state=v.day<12?'До решения':'Нужен ответ'}
 else {late.push(k);due++;state='Проверить'}
 }
 return [name,date(n),state]});
 return {view:u.stats([['На дату',date(v.day),'blue'],['В очереди',due,'gold'],['Исключений',hold,'red']])+u.table(['Копия','Срок','Статус'],rows,late),
 result:'На проверку — '+due+' · исключений — '+hold+' · закрыто — '+closed,
 why:hold?(v.day>=12?'С 20 марта пора запросить решение аналитика. Дата повторной проверки не снимает исключение.':'Срок выгрузки наступил. Решение нужно запросить 20 марта.'):v.day<2?'Подтверждение по таблице учитываем только с 10 марта, когда истекают её двое суток.':v.day<7?'Срок выгрузки ещё не наступил. Сравните 14 и 15 марта.':v.day>=30?'В очереди теперь и резервная копия. Для каждой выделенной строки ждём подтверждения владельца.':'Выгрузка вернулась в обычную очередь. Отсчёт по ней идёт с 8 марта.',tone:hold&&v.day>=12?'bad':due||hold?'warn':'ok'}
},tests:[[{},'На проверку — 1 · исключений — 1'],[{day:1},'На проверку — 0'],[{day:2},'На проверку — 1'],[{day:14,release:true},'На проверку — 3'],[{day:30,release:true,done:true},'На проверку — 3 · исключений — 0 · закрыто — 1']]};
  const questions = {
    q1: {"sec": "idea", "q": "Что оказалось в списке обычной проверки 16 марта?", "opts": [["Все четыре объекта"], ["Только временная таблица", 1], ["Снимок и резерв"]], "why": "Выгрузка достигла срока, но для неё действует исключение."},
    q2: {"sec": "code", "q": "Как обработать равенство времени и границы?", "opts": [["Считать срок наступившим", 1], ["Подождать ещё сутки"], ["Удалить всё автоматически"]], "why": "В договоре срок действует до границы, а на самой границе объект уже рассматривают.", "code": "if now >= deadline:", "lang": "python"},
    q3: {"sec": "method", "q": "Какой объект может вернуть запись после очистки?", "opts": [["Пустой реестр"], ["Новый календарь"], ["Более ранний снимок", 1]], "why": "В снимке хранится состояние, предшествующее изменению."},
    q4: {"sec": "method", "q": "Что доказывает отсутствие имени среди текущих версий S3?", "opts": [["Все версии исчезли"], ["Нужна проверка прошлых версий", 1], ["Резервных копий нет"]], "why": "Текущим может стать маркер удаления. Предыдущая версия может сохраниться."},
    q5: {"sec": "method", "q": "Что сделать, если дата рассмотрения исключения прошла?", "opts": [["Запросить решение владельца", 1], ["Молча считать паузу отменённой"], ["Убрать из реестра"]], "why": "В учебном договоре повторный просмотр и отмена исключения различаются."}
  };
  window.PAGE = {
    id:"de-13-3", short:"DE-13", title:"Срок хранения и удаление данных", where:"модуль «Дата инженерия», тема 13 «Доступ, хранение и восстановление», страница 13.3",
    aiData:"В начале 8 марта по UTC в учебную систему поступил файл. В тот же момент для простоты зафиксируем четыре копии одной записи. Загрузчик оставил временную таблицу на двое суток. Аналитик получил выгрузку на семь суток. В хранилище сохраняют снимок на четырнадцать суток. Администратор создал резервную копию на тридцать суток.",
    scene: {parts, mount, info:"Сроки хранения копий", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Сотрудник выгрузил файл из базы, положил его в рабочую папку и закрыл задачу. Через два дня база обновилась. Файл остался таким, каким был при выгрузке. Даже если записи в рабочей таблице уже нет, в файле её по-прежнему можно прочитать."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from pathlib import Path\nfrom datetime import datetime, timedelta\nimport csv\n\nnow = datetime.fromisoformat(\"2026-03-16T00:00:00Z\")\nresults = []\nwith Path(__file__).with_name(\"copies.csv\").open(encoding=\"utf8\") as f:\n    for row in csv.DictReader(f):\n        created = datetime.fromisoformat(row[\"created\"])\n        deadline = created + timedelta(days=int(row[\"days\"]))\n        status = \"в сроке\"\n        if now >= deadline:\n            status = \"исключение\" if row[\"review\"] else \"кандидат\"\n        results.append(status)\n        print(row[\"object\"], deadline.date(), status, row[\"owner\"], row[\"review\"])\nassert results == [\"кандидат\", \"исключение\", \"в сроке\", \"в сроке\"]", "out": "stage 2026-03-10 кандидат инженер \nexport 2026-03-15 исключение аналитик 2026-03-20\nsnapshot 2026-03-22 в сроке хранилище \nbackup 2026-04-07 в сроке администратор"}}, glossary:{"word1": {"t": "Срок хранения", "en": "retention period", "d": "Интервал, на который определённому набору данных назначена цель хранения."}, "word2": {"t": "Реестр копий", "en": "copy inventory", "d": "Список мест хранения с владельцами, сроками и состоянием проверки."}, "word3": {"t": "Исключение", "en": "hold", "d": "Задокументированная приостановка обычной обработки конкретного объекта."}, "word4": {"t": "Маркер удаления", "en": "delete marker", "d": "Специальная версия объекта, скрывающая старое содержимое при обычном обращении по имени."}, "word5": {"t": "Логическая копия", "en": "logical backup", "d": "Выгрузка описаний объектов и данных в виде, из которого их можно создать заново."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["copies.csv", "Реестр учебных копий с датами по UTC"], ["control.md", "Лист проверки владельца копии"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-13-3-retention.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Срок хранения и удаление данных». Задание — Владелец снял исключение с выгрузки 20 марта. На 22 марта в 00:00 UTC все четыре копии всё ещё числятся в реестре. Сколько кандидатов и какие подтверждения нужны? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кому передать работу». Сравни условия «9 марта» и «7 апреля». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Срок хранения и удаление данных» есть раздел «Что проверять после восстановления». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
