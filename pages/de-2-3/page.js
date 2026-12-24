(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Исходный файл", "В снимке три номера. Два статуса paid, один cancelled.", "3 заказа", "Сложить оплаты", "6 500 ₽", "Эталон"], ["Первая запись", "Отчёт ещё не создан. Прибавление к нулю случайно даёт нужный ответ.", "0 ₽", "+ 6 500 ₽", "6 500 ₽", "Совпало"], ["Ответ потерян", "Файл сохранился, хотя дежурный не получил подтверждение. Он повторяет тот же запуск.", "Файл на месте", "Ещё одна попытка", "Тот же снимок", "Вход прежний"], ["Вторая запись", "В файле уже есть первая сумма. Программа вновь прибавляет значения двух оплат.", "6 500 ₽", "+ 6 500 ₽", "13 000 ₽", "Сбой"], ["Проверка чтением", "Обе команды могли вернуть код ноль. Сравнение содержимого файла показывает расхождение.", "Ожидали 6 500", "Прочли 13 000", "Разница 6 500", "Тест упал"], ["Замена дня", "Поменяли способ записи. Две загрузки полных данных подряд приводят к одному состоянию.", "6 500 ₽", "Записать 6 500 ₽", "6 500 ₽", "Повтор прошёл"], ["Исправление", "Во втором снимке смоделируем ещё одну отмену. Нельзя просто пропустить уже известный день.", "1068 отменён", "− 4 460 ₽", "2 040 ₽", "Новый вход"], ["Плохой снимок", "В третьем файле дважды встретился номер 1082. Проверим и отказ, и старый результат.", "Дубль 1082", "Отказ до записи", "2 040 ₽", "Без изменений"]];
  const experiment = ["Какая проверка различает три реализации", "Первая попытка всегда начинается с пустого отчёта. Для каждой реализации отдельно проверьте повтор первого файла и замену его исправленным.", ["Проверка", "Получили", "Ожидали"], [["Прибавлять", [["Первый", "6 500", "6 500"], ["Повтор", "13 000", "6 500"], ["Вместо повтора исправление", "8 540", "2 040"]], "Два расхождения", "В обоих вторых запусках осталась сумма первой попытки."], ["Пропускать", [["Первый", "6 500", "6 500"], ["Повтор", "6 500", "6 500"], ["Вместо повтора исправление", "6 500", "2 040"]], "Одно расхождение", "Повтор пройдёт. Изменение того же дня останется незамеченным."], ["Заменять", [["Первый", "6 500", "6 500"], ["Повтор", "6 500", "6 500"], ["Вместо повтора исправление", "2 040", "2 040"]], "Три совпадения", "Каждый корректный снимок задаёт весь результат за день."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "2.3";
  const parts = [{"n": "01", "name": "День", "s": [0, 1]}, {"n": "02", "name": "Повтор", "s": [2, 3]}, {"n": "03", "name": "Тест", "s": [4, 5]}, {"n": "04", "name": "Поправка", "s": [6, 7]}];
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
 title:"Какие ошибки поймает набор тестов",
 hint:"Включайте проверки. Каждый опыт начинается с чистой папки. Найдите самую короткую комбинацию, которая выявит все три неисправности.",
 controls:[["first","Первая загрузка",true],["same","Повтор без изменений",false],["change","Исправление суммы",false],["reject","Отказ на дубле и проверка старого файла",false]],
 render(v,u){
   const runs=[["first","Первый файл",null,6500],["same","Повтор",6500,6500],["change","Исправление",6500,2040],["reject","Дубль",17,null]].filter(([k])=>v[k]);
   const variants=["Сложение","Пропуск","Ранняя очистка"];
   const rows=runs.map(([k,l,old,fresh])=>{
     const expected=fresh??old;
     const scores=[fresh===null?old:(old||0)+fresh,fresh===null?old:(old??fresh),fresh===null?"Пусто":fresh];
     return [l,...scores.map(x=>x===expected?"Прошёл":x==="Пусто"?"Пусто":u.num(x)+" ₽")];
   });
   const missed=variants.filter((_,i)=>rows.every(row=>row[i+1]==="Прошёл"));
   const n=3-missed.length;
   return {view:u.strip(variants.map(k=>[k,missed.includes(k)?"muted":"teal",missed.includes(k)?"Не выявлена":"Обнаружена"]))+(runs.length?u.table(["Опыт",...variants],rows,rows.flatMap((r,i)=>r.slice(1).some(k=>k!=="Прошёл")?[i]:[])):u.code("Нет выбранных проверок.")),
    result:"Найдено ошибок — "+n+" из 3",why:!runs.length?"Включите хотя бы одну проверку.":n===3?"Исправление распознаёт оба неверных способа записи. Сохранность при отказе проверяется отдельно.":"В ячейках показаны неожиданные значения. Мимо проверки прошли причины из списка — "+missed.join(", ").toLowerCase()+".",
    tone:n===3?"ok":n?"warn":"bad"};
 },
 tests:[[{},"0 из 3"],[{same:true},"1 из 3"],[{change:true},"2 из 3"],[{change:true,reject:true,first:false},"3 из 3"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Что вызвало удвоение в сцене?", "opts": [["Две разные даты"], ["Две оплаты по 6 500"], ["Прибавление к предыдущей сумме", 1]], "why": "Первый результат сохранился. Скрипт второй раз прибавил сумму того же файла."},
    q2: {"sec": "method", "q": "Где создавать второй файл отчёта в тесте повтора?", "opts": [["Использовать прежний путь", 1], ["В новом каталоге"], ["В папке другого теста"]], "why": "Второй вызов должен встретить результат первого."},
    q3: {"sec": "code", "q": "Что проверяет эта строка?", "opts": [["Код возврата"], ["Состояние файла у получателя", 1], ["Число вызовов функции"]], "why": "Здесь читают содержимое после записи. Возвращённое функцией значение могло быть верным даже при ошибке записи.", "code": "assert report.read_text(encoding=\"utf8\") == \"6500\"", "lang": "python"},
    q4: {"sec": "method", "q": "Как отличить замену от пропуска готового файла?", "opts": [["Загрузить исправленный снимок", 1], ["Дважды запустить один снимок"], ["Сравнить имена файлов"]], "why": "Исправление должно изменить уже записанное число."},
    q5: {"sec": "method", "q": "Зачем перед тестом отказа записывать 17?", "opts": [["Это количество заказов"], ["Это время запуска"], ["Чтобы заметить потерю старого отчёта", 1]], "why": "Исключение само по себе не гарантирует сохранность прежнего значения."}
  };
  window.PAGE = {
    id:"de-2-3", short:"DE-02", title:"Как проверить загрузчик с pytest", where:"модуль «Дата инженерия», тема 02 «Рабочая среда инженера», страница 2.3",
    aiData:"Сначала возьмите функцию, которая получает три строки и возвращает целое число. В её работе нет файлов и повторов. Интересно, исключает ли она отменённые заказы, замечает ли одинаковые номера и умеет ли отличить пустой день от нулевой суммы. Такой небольшой опыт с одной функцией называют модульным тестом.",
    scene: {parts, mount, info:"Тестирование загрузки", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Представьте две команды. Одна заменяет сумму дня значением из выгрузки. Вторая прибавляет его к тому, что уже записано. На пустом месте обе дадут одинаковый ответ. Чтобы увидеть разницу, нужен ещё один запуск, причём первый результат должен остаться на месте."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "load(source, report)\nassert report.read_text(encoding=\"utf8\") == \"6500\"\nload(source, report)\nassert report.read_text(encoding=\"utf8\") == \"6500\""}, "sample2": {"title": "Фрагмент на Python", "lang": "python", "code": "with pytest.raises(ValueError):\n    load(source, report)\n    assert report.read_text(encoding=\"utf8\") == \"17\""}, "sample3": {"title": "Команды терминала", "lang": "text", "code": "python -m pip install -r requirements.txt\npython -m pytest -q test_loader.py\npython -m pytest -q test_loader.py -k repeat"}, "sample4": {"title": "Фрагмент на Python", "lang": "python", "code": "if Path(report).exists():\n    result += int(Path(report).read_text(encoding=\"utf8\"))"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from tempfile import TemporaryDirectory\nfrom pathlib import Path\nfrom loader import load\n\ndata = \"1017,cancelled,2860\\n1068,paid,4460\\n1082,paid,2040\\n\"\nwith TemporaryDirectory() as folder:\n    source = Path(folder) / \"day.csv\"\n    report = Path(folder) / \"sales.txt\"\n    source.write_text(data, encoding=\"utf8\")\n    added = 0\n    for attempt in (1, 2):\n        added += load(source, report)\n        actual = int(report.read_text(encoding=\"utf8\"))\n        print(attempt, \"прибавление\", added, \"замена\", actual)\n        assert actual == 6500\n    assert added == 13000", "out": "1 прибавление 6500 замена 6500\n2 прибавление 13000 замена 6500"}}, glossary:{"word1": {"t": "Идемпотентность", "en": "idempotence", "d": "Повтор одной и той же операции оставляет выбранное состояние таким же, как после первой попытки."}, "word2": {"t": "Модульный тест", "en": "unit test", "d": "Проверка отдельной небольшой части программы на заданном входе."}, "word3": {"t": "Интеграционный тест", "en": "integration test", "d": "Проверка нескольких частей программы в совместной работе."}, "word4": {"t": "Фикстура", "en": "fixture", "d": "Механизм подготовки условий теста, например временной папки."}, "word5": {"t": "Параметризация", "en": "parametrization", "d": "Запуск одной проверки на нескольких наборах аргументов."}, "word6": {"t": "Мутация", "en": "mutation", "d": "Небольшая намеренная правка реализации, с помощью которой проверяют чувствительность тестов к ошибкам."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["loader.py", "Функция расчёта и запись полного дня"], ["test_loader.py", "Восемь тестовых случаев для pytest"], ["requirements.txt", "Версия pytest для упражнения"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-2-3-pytest-retry.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как проверить загрузчик с pytest». Задание — Вместо повторного 1082 добавьте строку с другим номером 1083, статусом paid и суммой 2040. Какой тест теперь нужен? Зачем различать номер и сумму? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какая проверка различает три реализации». Сравни условия «Прибавлять» и «Заменять». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как проверить загрузчик с pytest» есть раздел «Какие сбои остались за пределами опыта». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
