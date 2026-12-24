(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Чужой компьютер", "У коллеги другой путь к проекту. Он распаковывает материалы и проверяет версию Python.", "Папка shop", "python --version", "Python 3.11", "Старт"], ["Отдельная среда", "Установленные позже пакеты останутся внутри каталога проекта. Скрипт можно вызвать по полному пути.", "Python 3.11", "python -m venv .venv", ".venv", "Среда готова"], ["Команда", "Выбираем шестое число. Скрипт проверит календарную дату до чтения файла.", "--day 2026-03-06", "date.fromisoformat", "6 марта", "Дата принята"], ["Папка запуска", "В команде указано имя без каталога. В рабочей папке work файла нет.", "work", "--input days.csv", "work/days.csv", "Код 1"], ["Исправленный путь", "Ссылаемся на выгрузку в подпапке shop. Обе даты хранятся в одном файле.", "shop/days.csv", "Чтение CSV", "11 заказов", "Файл открыт"], ["Отбор", "Шесть марта встречается у восьми заказов. Четыре из них оплачены на момент снимка.", "11 строк", "День → статус", "8 → 4", "21 520 ₽"], ["Запись", "Имя результата указано явно. Сохраняем ещё и день, чтобы отличить этот отчёт от соседнего.", "6 марта", "--out six.csv", "2026-03-06,8,21520", "1 строка"], ["Повтор без данных", "На седьмое число в выгрузке строк нет. Ранее записанный файл по-прежнему содержит шестое число.", "7 марта", "0 строк за день", "six.csv без изменений", "Код 1"]];
  const experiment = ["Что увидит следующая программа", "Терминал открыт в work. В папке shop есть days.csv. Перед каждым опытом в six.csv записан результат за шестое. Предскажите, что останется в нём.", ["Признак", "Значение"], [["Восьмое", [["Вход", "shop/days.csv"], ["День", "8 марта"], ["Строк", "3"], ["В файле", "6 500 ₽"]], "Код 0", "Две суммы дают 6 500 ₽. Содержимое six.csv заменено, хотя имя файла осталось прежним."], ["Седьмое", [["Вход", "shop/days.csv"], ["День", "7 марта"], ["Строк", "0"], ["В файле", "21 520 ₽"]], "Код 1 · нет строк", "До записи дело не дошло. В файле остался результат за шестое."], ["Мимо папки", [["Вход", "days.csv"], ["День", "8 марта"], ["Строк", "не читали"], ["В файле", "21 520 ₽"]], "Код 1 · нет входа", "Не найден сам источник. Фильтр по дате ещё не применялся."], ["Ошибка даты", [["Вход", "shop/days.csv"], ["День", "30 февраля"], ["Строк", "не читали"], ["В файле", "21 520 ₽"]], "Код 2 · параметры", "Парсер отклонил дату до входа в функцию расчёта."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "2.1";
  const parts = [{"n": "01", "name": "Среда", "s": [0, 1]}, {"n": "02", "name": "Пути", "s": [2, 3]}, {"n": "03", "name": "Расчёт", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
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
 title:"Куда попадёт отчёт",
 hint:"Выберите рабочую папку и аргументы. Терминал сам подставит путь к скрипту. Найдите комбинацию, при которой правильная сумма окажется вне папки shop.",
 controls:[
  ["cwd","Текущая папка","work",[["work","work"],["shop","work/shop"]]],
  ["src","Аргумент --input","auto",[["auto","Пропустить"],["local","days.csv"],["sub","shop/days.csv"]]],
  ["day","День расчёта","08",[["06","6 марта"],["07","7 марта"],["08","8 марта"],["bad","30 февраля"]]],
  ["out","Записать в sales.csv",true]
 ],
 render(v,u){
   const dir=v.cwd==="shop"?"work/shop/":"work/",file=v.src==="auto"?"":v.src==="local"?"days.csv":"shop/days.csv";
   const input=file?dir+file:"work/shop/days.csv",dt=v.day==="bad"?"2026-02-30":"2026-03-"+v.day;
   const cmd="python "+(v.cwd==="shop"?"":"shop/")+"example.py --day "+dt+(file?" --input "+file:"")+(v.out?" --out sales.csv":"");
   const orders={"06":[7480,8030,2500,3510,null,null,null,null],"07":[],"08":[null,4460,2040]}[v.day];
   const error=!orders?"Неверная дата":input!=="work/shop/days.csv"?"Файл не найден":!orders.length?"Нет строк за день":"";
   const status=!orders?2:error?1:0,total=error?null:orders.reduce((a,x)=>a+(x||0),0);
   const route=[["Разбор",dt,!orders?"red":"teal"],["Чтение",!orders?"Не началось":input,!orders?"muted":error?"red":"blue"],["Результат",error?"Нет записи":v.out?dir+"sales.csv":"Только журнал",error?"muted":"teal"]];
   return {view:u.code(cmd)+u.line(route),result:"Код "+status+" · "+(error||u.num(total)+" ₽"),
     why:!orders?"Парсер не смог получить дату и не проверял путь.":status&&input!=="work/shop/days.csv"?"Есть только work/shop/days.csv. Сравните его с путём на втором шаге.":status?"Заголовок есть, но за 7 марта нет ни одной строки. Новой суммы нет.":"Выбрано строк за день — "+orders.length+", из них с оплатой — "+orders.filter(x=>x!==null).length+". "+(v.out?"Выход отсчитывается от "+dir:"Без --out отчёт остаётся только в выводе."),tone:error?"bad":"ok"};
 },
 tests:[[{},"6 500"],[{cwd:"shop",src:"sub"},"Файл не найден"],[{day:"bad"},"Код 2"],[{day:"07"},"Нет строк"],[{day:"06"},"21 520"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в конце сцены осталась старая сумма?", "opts": [["Ноль заменил сумму"], ["За седьмое нет строк, программа остановилась до записи", 1], ["Дата изменила имя файла"]], "why": "Остановка произошла в расчёте. Файл за шестое сохранился."},
    q2: {"sec": "method", "q": "Какой путь ищет команда из work при явном --input days.csv?", "opts": [["work/days.csv", 1], ["work/shop/days.csv"], [".venv/days.csv"]], "why": "Относительный путь отсчитывается от папки запущенного процесса."},
    q3: {"sec": "code", "q": "Когда отвергнут 30 февраля?", "opts": [["При записи"], ["После суммирования"], ["При разборе параметров", 1]], "why": "Аргумент сразу преобразуют в дату. Невозможное значение даст ошибку параметра.", "code": "parser.add_argument(\"--day\", type=date.fromisoformat, default=date(2026, 3, 8))", "lang": "python"},
    q4: {"sec": "method", "q": "Что запишется для трёх отменённых заказов за день?", "opts": [["Нет файла"], ["Три строки на входе и ноль рублей", 1], ["Код 2"]], "why": "Данные за день пришли. В сумму не попал ни один заказ."},
    q5: {"sec": "method", "q": "Что полезнее для журнала расчёта?", "opts": [["Все исходные строки"], ["Полный адрес с паролем"], ["День, число строк, категория ошибки", 1]], "why": "Этих полей достаточно, чтобы начать диагностику и не распространять содержимое записей."}
  };
  window.PAGE = {
    id:"de-2-1", short:"DE-02", title:"Скрипт с параметрами и журналом", where:"модуль «Дата инженерия», тема 02 «Рабочая среда инженера», страница 2.1",
    aiData:"В `days.csv` есть заказы за 6 и 8 марта. В каждой строке записаны номер, день создания, состояние на начало 12 марта и сумма в рублях. Для 8 марта получаем три строки. Два оплаченных заказа на 4 460 и 2 040 ₽ дают 6 500 ₽. За шестое в файле восемь строк, из них оплачены четыре.",
    scene: {parts, mount, info:"Параметры и журнал", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В первом уроке мы меняли момент, до которого известна история заказа. Сейчас зафиксируем его на начало 12 марта. Менять будем день создания заказов. Так можно разобраться с запуском программы, не пересчитывая заодно всю историю статусов."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Команды терминала", "lang": "text", "code": "python shop/example.py --input shop/days.csv --day 2026-03-08 --out sales.csv"}, "sample2": {"title": "Команды терминала", "lang": "text", "code": ".venv/Scripts/python.exe example.py --day 2026-03-06 --input days.csv --out six.csv\n.venv/bin/python example.py --day 2026-03-06 --input days.csv --out six.csv"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import argparse\nimport logging\nimport sys\nfrom datetime import date\nfrom pathlib import Path\nfrom daily import calculate\n\nlogging.basicConfig(level=logging.INFO, stream=sys.stdout,\n                    format=\"%(levelname)s %(message)s\")\nparser = argparse.ArgumentParser(description=\"Сумма оплаченных заказов\")\nparser.add_argument(\"--day\", type=date.fromisoformat, default=date(2026, 3, 8))\nparser.add_argument(\"--input\", type=Path, default=Path(__file__).with_name(\"days.csv\"))\nparser.add_argument(\"--out\", type=Path)\nargs = parser.parse_args()\ntry:\n    rows, total = calculate(args.input, args.day)\n    if len(sys.argv) == 1:\n        assert (rows, total) == (3, 6500)\n    if args.out:\n        if args.out.resolve() == args.input.resolve():\n            raise ValueError(\"выход совпал со входом\")\n        args.out.write_text(f\"day,rows,total\\n{args.day},{rows},{total}\\n\", encoding=\"utf8\")\n    logging.info(\"день=%s строк=%s сумма=%s\", args.day, rows, total)\nexcept (ValueError, OSError) as error:\n    reason = str(error) if type(error) is ValueError else type(error).__name__\n    logging.error(\"день=%s причина=%s\", args.day, reason)\n    sys.exit(1)", "out": "INFO день=2026-03-08 строк=3 сумма=6500"}}, glossary:{"word1": {"t": "Параметр", "en": "argument", "d": "Значение, которое пользователь передаёт программе при запуске."}, "word2": {"t": "Виртуальное окружение", "en": "virtual environment", "d": "Каталог с интерпретатором Python и изолированным набором пакетов проекта."}, "word3": {"t": "Рабочая папка", "en": "working directory", "d": "Каталог, относительно которого процесс разрешает относительные пути."}, "word4": {"t": "Журнал", "en": "log", "d": "Последовательность сообщений о ходе работы программы."}, "word5": {"t": "Код возврата", "en": "exit status", "d": "Число, которое получает вызывающая программа после завершения процесса."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["daily.py", "Чтение и расчёт за один день"], ["days.csv", "Заказы за два дня на начало 12 марта"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-2-1-run-options.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Скрипт с параметрами и журналом». Задание — Создайте три копии входа. Первую оставьте пустой, во второй сохраните только заголовок, а в третьей оставьте заголовок и заказ 1017. Запустите расчёт за 8 марта с отдельным именем результата для каждого случая. Что появится в журнале и в папке? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что увидит следующая программа». Сравни условия «Восьмое» и «Ошибка даты». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Скрипт с параметрами и журналом» есть раздел «Чего мы не проверили». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
