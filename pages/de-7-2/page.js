(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Контрольная поставка", "Срез содержит и отменённый заказ. Строк три, оплачены два номера.", "8 марта", "3 заказа", "2 оплаты", "6 500 ₽"], ["Повторяем ключ", "Заменяем один номер другим, не меняя его сумму. Число записей остаётся три.", "1068 → 1082", "unique", "Повтор 1082", "1 группа"], ["Проверяем покупателя", "Возвращаем ключ на место и меняем клиента. Строка с номером 999 отсутствует в справочнике.", "111 → 999", "relationships", "Нет клиента", "1 ссылка"], ["Исправляем ссылку", "Подставляем прежний номер 111. Он есть в списке зарегистрированных покупателей.", "999 → 111", "Справочник", "Клиент найден", "0 нарушений"], ["Меняем букву", "Вместо договорённой записи об отмене поступил другой вариант написания. В оплатах ничего не меняется.", "cancelled → canceled", "accepted_values", "Нет в списке", "1 значение"], ["Теряем ноль", "Возвращаем статус и меняем сумму. Номера заказов, клиенты и статусы по-прежнему допустимы.", "4 460 → 446 ₽", "Сложить оплаты", "2 486 ₽", "3 заказа"], ["Сравниваем с кассой", "В контрольной поставке всё ещё 6 500 ₽. Группа за 8 марта попадает в результат теста.", "6 500 ₽", "Минус 2 486 ₽", "Разница 4 014 ₽", "1 дата"], ["Пропадает весь файл", "Ключи больше не повторяются, ведь записей нет. Отдельная контрольная строка всё ещё требует три заказа.", "0 строк", "Сверка с кассой", "Нет 8 марта", "1 дата"]];
  const experiment = ["Какой набор проверок достаточен", "Выберите набор. В каждой строке отдельная поставка. Попробуйте сократить набор, сохранив обнаружение всех четырёх дефектов.", ["Дефект", "Пойман", "Чем"], [["Только количество", [["Повтор номера", "Нет", "3 строки"], ["Клиент 999", "Нет", "3 строки"], ["Статус canceled", "Нет", "3 строки"], ["Сумма 446", "Нет", "3 строки"]], "0 из 4", "Все четыре изменения сохраняют число записей."], ["Ключ и ссылка", [["Повтор номера", "Да", "unique"], ["Клиент 999", "Да", "relationships"], ["Статус canceled", "Нет", "—"], ["Сумма 446", "Нет", "—"]], "2 из 4", "Правильные ключи не гарантируют привычное написание статуса или правильную цену."], ["Добавить список статусов", [["Повтор номера", "Да", "unique"], ["Клиент 999", "Да", "relationships"], ["Статус canceled", "Да", "accepted_values"], ["Сумма 446", "Нет", "—"]], "3 из 4", "Последняя поставка проходит все проверки полей этого набора."], ["Добавить сверку по дням", [["Повтор номера", "Да", "unique"], ["Клиент 999", "Да", "relationships"], ["Статус canceled", "Да", "accepted_values"], ["Сумма 446", "Да", "reconcile"]], "4 из 4", "Каждая проверка нужна хотя бы для одного из этих четырёх дефектов. Пустые ключи потребуют отдельного условия."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "7.2";
  const parts = [{"n": "01", "name": "Основа", "s": [0, 1]}, {"n": "02", "name": "Ключи", "s": [2, 3]}, {"n": "03", "name": "Суммы", "s": [4, 5]}, {"n": "04", "name": "Контроль", "s": [6, 7]}];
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
 title:"Какой дефект останется незамеченным",
 hint:"Соберите набор проверок для четырёх испорченных копий файла. Попробуйте убрать одно условие и предскажите, какая строка пройдёт.",
 controls:[
  ["uniq","Нет повторов номера",true],
  ["fk","Клиент есть в справочнике",true],
  ["status","Статус из списка",false],
  ["amount","Число заказов и сумма за день",false],
  ["nullcase","Добавить пятую копию с пустым номером",false]
 ],
 render(v,u){
  const input=[[1082,113,"paid",2040],[1017,103,"cancelled",2860],[1068,111,"paid",4460]];
  const cases=[["Повтор",2,0,1082],["Клиент",2,1,999],["Статус",1,2,"canceled"],["Сумма",2,3,446]];
  if(v.nullcase)cases.push(["Нет номера",2,0,null]);
  const faults=cases.map(([label,i,j,val])=>{
   const rows=input.map(a=>[...a]);rows[i][j]=val;
   const keys=rows.map(a=>a[0]).filter(k=>k!==null);
   const bad=[];
   if(v.uniq&&new Set(keys).size<keys.length)bad.push("unique");
   if(v.fk&&rows.some(r=>![103,111,113].includes(r[1])))bad.push("relationships");
   if(v.status&&rows.some(r=>!["paid","created","cancelled"].includes(r[2])))bad.push("accepted_values");
   if(v.amount&&(rows.length!==3||rows.reduce((s,r)=>s+(r[2]==="paid"?r[3]:0),0)!==6500))bad.push("reconcile");
   return [label,String(val??"NULL"),bad.join(", ")];
  });
  const caught=faults.filter(r=>r[2]).length;
  return {result:"Найдено "+caught+" из "+faults.length+" · пропущено "+(faults.length-caught),
   tone:caught===faults.length?"ok":"warn",
   why:v.nullcase?"Для пятого случая понадобится ещё not_null. Уникальность сравнивает заполненные номера.":caught===4?"У каждого дефекта свой сигнал. Отключите любой из четырёх тестов, и один файл пройдёт.":"Пропущены дефекты из строк без сигнала. Сумма и размер не меняются при подмене номера или кода покупателя.",
   view:u.table(["Дефект","Подмена","Сигнал"],faults.map(([l,x,t])=>[l,x,t||"Нет"]),faults.flatMap((r,i)=>r[2]?[i]:[]))+
    u.stack([["Найдено",caught,"teal"],["Пропущено",faults.length-caught,"red"]].filter(r=>r[1]>0))};
 },
 tests:[[{},"2 из 4"],[{uniq:false,fk:false},"0 из 4"],[{status:true,amount:true},"4 из 4"],[{status:true,amount:true,nullcase:true},"4 из 5"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене замена 1068 на 1082 не изменила итог?", "opts": [["Одновременно исправилась цена"], ["Изменился только идентификатор", 1], ["Вторая строка автоматически удалилась"]], "why": "Сумма считается по всем оплаченным строкам, а номера на этом шаге не используются."},
    q2: {"sec": "method", "q": "Что произойдёт при отсутствии всех строк заказов и наличии контрольной даты?", "opts": [["Упадёт только unique"], ["Сверка не увидит дату"], ["Сверка обнаружит пропуск", 1]], "why": "Полное соединение сохраняет контрольную строку. Для проверки уникальности вход пуст."},
    q3: {"sec": "code", "q": "Что задаёт строка конфигурации?", "opts": [["Две проверки одного поля", 1], ["Первичный ключ в самой базе"], ["Порядок подсчёта суммы"]], "why": "dbt выполнит запросы на отсутствие пустых значений и повторов. Создание ограничений базы здесь не задано.", "code": "data_tests: [not_null, unique]", "lang": "python"},
    q4: {"sec": "method", "q": "Какое изменение пропустит проверка связи?", "opts": [["Клиент 999"], ["Замена 111 на существующего 113", 1], ["Справочник без всех трёх клиентов"]], "why": "Оба номера существуют. Проверка не устанавливает настоящего владельца заказа."},
    q5: {"sec": "method", "q": "Что означает одна строка нарушения в reconcile?", "opts": [["Повреждён ровно один заказ"], ["Проблема на один рубль"], ["Не сошёлся один день", 1]], "why": "В проверку попадают группы по дням. Внутри группы могут быть разные нарушения."},
    q6: {"sec": "method", "q": "Чем проверить логику модели перед получением нового файла?", "opts": [["Модульным тестом на подготовленных строках", 1], ["Временем загрузки вчерашнего файла"], ["Числом успешных запусков"]], "why": "Известный вход и ожидаемый выход позволяют испытать новое правило до поступления настоящих данных."}
  };
  window.PAGE = {
    id:"de-7-2", short:"DE-07", title:"Какие ошибки ловят тесты данных", where:"модуль «Дата инженерия», тема 07 «Витрины на SQL и dbt», страница 7.2",
    aiData:"Срез на начало 12 марта содержит три состояния заказов за 8 марта. Запись 1082 принадлежит клиенту 113 и даёт 2 040 ₽, запись 1068 — клиенту 111 и даёт 4 460 ₽. У клиента 103 заказ 1017 на 2 860 ₽ отменён. Его номер должен присутствовать, хотя в сумму оплаты он ничего не добавляет.",
    scene: {parts, mount, info:"Тесты данных в dbt", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Пусть магазин обещал одну строку на заказ. Представьте, что при повторной отправке заказа 1082 он попал в файл дважды. Запрос, который группирует строки по номеру и оставляет группы размером больше единицы, покажет именно такой сбой. На исходной поставке он должен вернуть пустой результат."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Конфигурация YAML", "lang": "text", "code": "- name: customer_id\n  data_tests:\n    - not_null\n    - relationships:\n        arguments:\n          to: ref('customers')\n          field: customer_id"}, "sample2": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install -r requirements.txt\npython project.py\ncd shop_72\ndbt build --profiles-dir ."}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from collections import Counter\n\nbase = [(1082,113,\"paid\",2040), (1017,103,\"cancelled\",2860),\n        (1068,111,\"paid\",4460)]\ncustomers = {113,103,111}\nstatuses = {\"created\",\"paid\",\"cancelled\"}\n\ndef checks(rows):\n    ids = Counter(r[0] for r in rows if r[0] is not None)\n    bad = {\n        \"not_null\": any(None in r for r in rows),\n        \"unique\": any(n > 1 for n in ids.values()),\n        \"relationships\": any(r[1] not in customers for r in rows),\n        \"accepted_values\": any(r[2] not in statuses for r in rows),\n        \"reconcile\": (len(rows), sum(r[3] for r in rows if r[2]==\"paid\"))\n                     != (3, 6500),\n    }\n    return [name for name, failed in bad.items() if failed]\n\nassert checks(base) == []\nfor i, field, value, expected in [\n    (2, 0, 1082, \"unique\"),\n    (2, 1, 999, \"relationships\"),\n    (1, 2, \"canceled\", \"accepted_values\"),\n    (2, 3, 446, \"reconcile\"),\n]:\n    copy = [list(r) for r in base]\n    copy[i][field] = value\n    print(value, checks(copy))\n    assert checks(copy) == [expected]\nprint(\"empty\", checks([]))\nassert checks([]) == [\"reconcile\"]", "out": "1082 ['unique']\n999 ['relationships']\ncanceled ['accepted_values']\n446 ['reconcile']\nempty ['reconcile']"}}, glossary:{"word1": {"t": "Тест данных", "en": "Data test", "d": "Запрос, который ищет нарушения заданного условия в таблице или представлении."}, "word2": {"t": "Полное внешнее соединение", "en": "Full outer join", "d": "Соединение, которое сохраняет несовпавшие строки обеих сторон."}, "word3": {"t": "Модульный тест", "en": "Unit test", "d": "Проверка вычисления на заранее заданных входных данных и ожидаемом ответе."}, "word4": {"t": "Контрольная строка", "en": "Control record", "d": "Независимые ожидаемые показатели поставки для сверки."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.py", "Создаёт папку shop_72 с проектом dbt и учебными данными"], ["requirements.txt", "Проверенные версии для Python 3.11"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-7-2-dbt-data-tests.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Какие ошибки ловят тесты данных». Задание — Вместо потери нуля уменьшите сумму заказа 1068 на 100 ₽, а у 1082 прибавьте 100 ₽. Какие проверки сработают и какой контроль стоит добавить? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какой набор проверок достаточен». Сравни условия «Только количество» и «Добавить сверку по дням». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Какие ошибки ловят тесты данных» есть раздел «Что проверять до настоящей поставки». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
