(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Граница среза", "Магазин выбрал оплаченные заказы 8 марта по состоянию до начала 10 марта. Каждый номер в партии встречается один раз.", "8 марта", "Срез до 10 марта", "1082, 1017, 1068", "3 заказа"], ["Объект", "Сохраняем содержимое отдельно от будущего рабочего процесса. Для чтения понадобятся контейнер и ключ.", "Файл CSV", "Запись в raw", "batch-01.csv", "1 объект"], ["Чтение", "Роль вычислителя получает доступ к этой партии. Номера проверяем перед сложением.", "3 строки", "Проверка номеров", "3 разных заказа", "Повторов 0"], ["Первая попытка", "Процесс успел сложить суммы. До записи в витрину машина остановилась.", "2 040 + 2 860 + 4 460", "Сбой после суммы", "Строк ещё нет", "Вход сохранён"], ["Новый процесс", "Второй запуск получает прежний ключ. Из временной памяти первого запуска ничего не потребуется.", "batch-01.csv", "Прочитать заново", "9 360 ₽", "3 заказа"], ["Публикация", "Закрепляем результат за днём и срезом. Теперь его можно получить из аналитической базы.", "8 и 10 марта", "Запись в mart", "1 строка", "9 360 ₽"], ["Повтор", "После успешной записи задача запустилась ещё раз. По тому же ключу в витрине уже есть запись.", "День и срез", "Обновление по ключу", "Всё ещё 1 строка", "9 360 ₽"], ["Чтение отчёта", "Рабочий процесс остановлен. Аналитику доступна только агрегированная строка без исходных номеров.", "Аналитик", "Чтение mart", "Один итог", "9 360 ₽"]];
  const experiment = ["Кто продолжит работу после отказа", "Выберите вариант размещения и причину остановки. Сопоставьте обязанности команды с тем, какие данные уцелели.", ["Объект проверки", "Состояние", "Кто действует"], [["Своя машина", [["Входная партия", "Есть", "Инженер"], ["Система машины", "Сбой", "Команда"], ["Витрина", "0 строк", "Инженер"]], "Повтор из объекта", "Команда восстанавливает рабочую среду. Вход из трёх чеков сохранён независимо."], ["Управляемая задача", [["Входная партия", "Есть", "Инженер"], ["Среда запуска", "Сбой", "Провайдер"], ["Витрина", "0 строк", "Инженер"]], "Проверить повтор", "После восстановления среды команда сверяет результат и при необходимости запускает задачу снова."], ["Отказ в чтении", [["Входная партия", "Есть", "Владелец"], ["Роль процесса", "Нет чтения", "Команда"], ["Витрина", "0 строк", "Инженер"]], "Проверить права", "Переход на управляемую задачу сам по себе не выдаёт ей разрешение на исходную партию."], ["После публикации", [["Входная партия", "Есть", "Владелец"], ["Вычислитель", "Остановлен", "Команда"], ["Витрина", "1 строка", "Аналитик"]], "9 360 ₽ доступны", "Аналитическая база продолжает обслуживать чтение. Чтобы открыть итог, возвращать вычислитель не нужно."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "14.1";
  const parts = [{"n": "01", "name": "Вход", "s": [0, 1]}, {"n": "02", "name": "Обработка", "s": [2, 3]}, {"n": "03", "name": "Витрина", "s": [4, 5]}, {"n": "04", "name": "Повтор", "s": [6, 7]}];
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
  title:'Что осталось после сбоя загрузки',
  hint:'Передвиньте остановку с момента до публикации на момент после неё. Когда один повтор приведёт к сумме 18 720 ₽?',
  controls:[
    ['where','Рабочая среда','own',[['own','Своя машина'],['service','Управляемая задача']]],
    ['store','Где исходная партия','object',[['object','Отдельный объект'],['temp','Временный диск']]],
    ['fail','Что произошло','before',[['before','Сбой до записи'],['after','Сбой после записи'],['denied','Нет чтения']]],
    ['retry','Запустить повтор',true],
    ['key','Обновлять по дню и срезу',true]
  ],
  render(v,u){
    const denied=v.fail==='denied', survived=v.store==='object'||denied;
    let count=v.fail==='after'?1:0;
    const first=count?'Строка записана до остановки':denied?'Роль не прочитала вход':'Сумма осталась в памяти';
    const steps=[['Попытка 1',first,count?'teal':'gold']];
    if(v.retry){
      if(survived&&!denied){
        const old=count;count=v.key?1:count+1;
        steps.push(['Попытка 2',old?(v.key?'Обновлена прежняя запись':'Добавлена вторая запись'):'Появилась первая строка',count>1?'red':'teal']);
      }else steps.push(['Попытка 2',denied?'Снова нет разрешения':'Исходный файл потерян','red']);
    }
    const owner=denied?'Владелец доступа':v.where==='own'?'Команда магазина':'Провайдер среды';
    return {
      result:'Строк '+count+' · '+(count?u.num(count*9360)+' ₽':'суммы нет')+' · вход '+(survived?'есть':'утрачен'),
      why:(denied?'Отказ в чтении требует проверки роли. ':!survived?'Партия пропала вместе с процессом. ':count>1?'Повтор добавил ещё одну строку к тому же срезу. ':'Вход можно прочитать снова. ')+
        (count===1?'Сумма для аналитика верна.':'Публикацию надо проверить до выдачи аналитику.'),
      view:u.flow([['Вход',survived?'3 заказа':'Потерян',survived?'blue':'red'],['Среда',v.where==='own'?'Машина':'Сервис'],['Витрина','Строк '+count,count===1?'teal':'red']])+
        u.line(steps)+u.table(['Задача','Ответственный'],[[denied?'Права':'Рабочая среда',owner],['Сверка итога','Инженер магазина']]),
      tone:count!==1?'bad':survived?'ok':'warn'
    };
  },
  tests:[[{},'Строк 1 · 9360 ₽ · вход есть'],[{fail:'after',key:false},'Строк 2 · 18720 ₽'],[{store:'temp'},'Строк 0 · суммы нет · вход утрачен'],[{store:'temp',fail:'after'},'Строк 1 · 9360 ₽ · вход утрачен'],[{where:'service',fail:'denied'},'Строк 0 · суммы нет · вход есть']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене новый процесс смог повторить расчёт?", "opts": [["От прежней машины сохранилась память"], ["Партия записана независимо", 1], ["Аналитик заново ввёл все суммы"]], "why": "Программе известен ключ сохранённого объекта. Промежуточная сумма и участие аналитика для восстановления не нужны."},
    q2: {"sec": "code", "q": "Какое сочетание не позволит создать вторую строку для того же отчёта?", "opts": [["День и граница среза", 1], ["Номер попытки и время запуска"], ["Только сумма"]], "why": "У повторов день и срез одинаковы. Номер попытки меняется, а сумма может совпасть у разных дней.", "code": "PRIMARY KEY(day,cut)", "lang": "python"},
    q3: {"sec": "method", "q": "Что показывает пара (0, None) после остановки?", "opts": [["Продаж было на 0 ₽"], ["Объект удалён"], ["В таблице ещё нет результата", 1]], "why": "Пустая таблица не содержит значений для суммирования. Строка отчёта появится после успешной загрузки."},
    q4: {"sec": "method", "q": "Кто выбирает доступ аналитика к сырым заказам?", "opts": [["Провайдер по сумме чека"], ["Ответственные за данные в магазине", 1], ["Программа по имени контейнера"]], "why": "Команда задаёт права и проверяет их применение. Путь и цена заказа не определяют разрешения автоматически."},
    q5: {"sec": "method", "q": "Какую проверку можно выполнить с Moto?", "opts": [["Форму записи объекта и обратное чтение", 1], ["Фактическую стоимость AWS"], ["Время восстановления региона"]], "why": "Локальная имитация отвечает на вызовы клиента. Инфраструктура и расчёты провайдера не участвуют."}
  };
  window.PAGE = {
    id:"de-14-1", short:"DE-14", title:"Хранение и вычисления в облаке", where:"модуль «Дата инженерия», тема 14 «Облачная инфраструктура и стоимость», страница 14.1",
    aiData:"Возьмём заказы от 8 марта на срез до 10 марта. В файле уже отобраны оплаченные заказы 1082, 1017 и 1068. Их суммы равны 2 040, 2 860 и 4 460 ₽. Здесь не нужно восстанавливать статус из журнала. За отбор отвечает программа выгрузки у источника. Это существенная граница ответственности. Ошибка в статусах способна дойти до отчёта даже при безупречной доставке.",
    scene: {parts, mount, info:"Хранение и вычисления", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"У программы есть три разных результата. Выгрузка отвечает на вопрос, что прислал магазин. Промежуточное число помогает продолжить расчёт, пока программа работает. Готовая строка витрины нужна аналитику и после завершения задачи."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import csv\nimport io\nimport json\nimport sqlite3\nfrom tempfile import TemporaryDirectory\nfrom pathlib import Path\n\ncfg = json.loads(Path(\"resources.json\").read_text(encoding=\"utf-8\"))\nbatch = b\"order_id,paid_rub\\n1082,2040\\n1017,2860\\n1068,4460\\n\"\n\n\ndef transform(body):\n    rows = list(csv.DictReader(io.StringIO(body.decode())))\n    assert len(rows) == len({row[\"order_id\"] for row in rows}) == 3\n    return sum(int(row[\"paid_rub\"]) for row in rows)\n\n\nif __name__ == \"__main__\":\n    db = sqlite3.connect(\":memory:\")\n    db.execute(\"CREATE TABLE mart(day TEXT, cut TEXT, total INT, PRIMARY KEY(day,cut))\")\n    with TemporaryDirectory() as folder:\n        obj = Path(folder) / cfg[\"bucket\"] / cfg[\"key\"]\n        obj.parent.mkdir(parents=True)\n        obj.write_bytes(batch)\n        for stop in [True, False, False]:\n            value = transform(obj.read_bytes())\n            if not stop:\n                with db:\n                    db.execute(\"\"\"INSERT INTO mart VALUES (?,?,?)\n                                  ON CONFLICT(day,cut) DO UPDATE SET total=excluded.total\"\"\",\n                               (cfg[\"day\"], cfg[\"cut\"], value))\n            print(\"Вход\", obj.exists(), \"витрина\",\n                  db.execute(\"SELECT count(*),sum(total) FROM mart\").fetchone())\n        assert db.execute(\"SELECT total FROM mart\").fetchall() == [(9360,)]\n    db.close()", "out": "Вход True витрина (0, None)\nВход True витрина (1, 9360)\nВход True витрина (1, 9360)"}}, glossary:{"word1": {"t": "Объектное хранилище", "en": "Object storage", "d": "Хранилище, в котором по ключу обращаются к содержимому объекта и его метаданным."}, "word2": {"t": "Ключ", "en": "Object key", "d": "Имя, которое указывает на объект внутри контейнера."}, "word3": {"t": "Вычислитель", "en": "Compute worker", "d": "Процесс или выделенный для него ресурс, на котором выполняется задача."}, "word4": {"t": "Управляемый сервис", "en": "Managed service", "d": "Услуга, в которой провайдер поддерживает оговорённую часть программной среды."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["resources.json", "Учебная схема объекта, прав чтения и времени жизни ресурсов."], ["s3_demo.py", "Локальная проверка put_object и get_object через Boto3 и Moto с блокировкой сетевых соединений."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-14-1-cloud-compute.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Хранение и вычисления в облаке». Задание — Представьте, что в витрину добавляют срез после отмены заказа 1017. У среза новая дата и сумма 6 500 ₽. Сколько строк станет в таблице после двух успешных попыток на новом входе? Как аналитику выбрать нужную? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Кто продолжит работу после отказа». Сравни условия «Своя машина» и «После публикации». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Хранение и вычисления в облаке» есть раздел «Когда повтор по ключу не спасёт». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
