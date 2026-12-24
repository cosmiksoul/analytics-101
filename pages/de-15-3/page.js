(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Доставка", "В 07:42 есть файл из 38 событий. Приёмка остановилась. Пока выдаём старый проверенный срез.", "Версия 10", "38 строк на входе", "Версия 10", "47 860 ₽"], ["Вопрос аналитику", "Предупреждаем о задержке и называем время следующего сообщения. Дату в старом отчёте не меняем.", "07:42", "Уведомление", "Следующая связь", "07:55"], ["Лишняя запись", "Сравнение кратности пар выявило повтор оплаты заказа 1068. Второй оплаты в реестре нет.", "1068", "Дважды вместо раза", "1 лишнее событие", "+1"], ["Пропуск", "Обратная разница нашла пропавшую оплату. Создание заказа осталось, поэтому список номеров совпал.", "1193", "Нет оплаты", "1 пропуск", "−1"], ["Настоящая отмена", "Изменение статуса 1017 подтверждено магазином. Оно должно повлиять на день создания заказа.", "1017", "Отмена 11 марта", "Исправить 8 марта", "−2 860 ₽"], ["Повторный файл", "Магазин выдал полную историю ещё раз. Проверяем обе разницы и контрольные суммы по дням.", "38 строк", "0 лишних и 0 пропусков", "3 дня проверены", "Вход принят"], ["Выдача", "Шестое и седьмое числа не изменились. Одной транзакцией обновляем восьмое и дату среза.", "47 860 ₽", "− 2 860 ₽", "45 000 ₽", "Версия 12"], ["Защита", "Читаем версию под нужной ролью. Повтор того же входа не требует нового изменения дней.", "3 суммы", "Повтор", "0 записей", "Подтверждено"]];
  const experiment = ["Какое исправление принять", "Сравните результат трёх решений. Числа соответствуют доступным пользователю суммам по дням. Объясните каждое отклонение до открытия вывода.", ["День", "Сумма"], [["Оставить прежнее", [["6 марта", "21 520 ₽"], ["7 марта", "16 980 ₽"], ["8 марта", "9 360 ₽"]], "47 860 ₽ · версия 10", "Допустимо на время расследования при явной пометке. Отмены 1017 здесь ещё нет."], ["Только убрать дубль", [["6 марта", "18 010 ₽"], ["7 марта", "16 980 ₽"], ["8 марта", "6 500 ₽"]], "41 490 ₽ · отклонить", "У 1193 пропала оплата на 3 510 ₽. Проверка лишь восьмого дала бы ложное подтверждение."], ["Взять полный файл", [["6 марта", "21 520 ₽"], ["7 марта", "16 980 ₽"], ["8 марта", "6 500 ₽"]], "45 000 ₽ · версия 12", "Оплата 1193 на месте. Изменение единственного дня объясняется отменой 1017."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "15.3";
  const parts = [{"n": "01", "name": "Сигнал", "s": [0, 1]}, {"n": "02", "name": "Поиск", "s": [2, 3]}, {"n": "03", "name": "Ремонт", "s": [4, 5]}, {"n": "04", "name": "Сдача", "s": [6, 7]}];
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
 title:'Примите или задержите поставку',hint:'Попробуйте обмануть одну проверку и выясните, какая другая обнаружит дефект. Расчёт по спорному входу виден только в этой модели.',
 controls:[['copies','Экземпляров оплаты 1068',2,0,3,1,'шт.'],['status','Событие для 1193','lost',[['lost','Пропуск'],['wrong','Подмена на created'],['paid','Оплата']]],['gate','Условие выдачи','rows',[['rows','38 строк'],['keys','Ключи'],['sales','Итоги по дням'],['all','Все проверки']]]],
 render(v,u){
 const src=[[1016,7,8460,[["created","07 14:13:06"],["paid","07 14:35:06"]]],[1017,8,2860,[["created","08 16:54:49"],["paid","08 16:57:49"],["cancelled","11 14:57:49"]]],[1032,6,5720,[["created","06 18:34:10"],["paid","06 19:04:10"],["cancelled","09 07:04:10"]]],[1037,6,690,[["created","06 12:38:46"],["paid","06 13:18:46"],["cancelled","06 15:18:46"]]],[1067,7,3790,[["created","07 13:52:21"],["paid","07 14:15:21"],["cancelled","08 00:15:21"]]],[1068,8,4460,[["created","08 23:38:59"],["paid","09 00:09:59"]]],[1071,6,7480,[["created","06 23:33:31"],["paid","06 23:56:31"]]],[1082,8,2040,[["created","08 10:25:42"],["paid","08 10:52:42"]]],[1153,6,8030,[["created","06 15:43:18"],["paid","06 16:15:18"]]],[1154,7,450,[["created","07 14:24:46"],["paid","07 14:43:46"]]],[1180,6,6900,[["created","06 20:59:47"],["paid","06 21:27:47"],["cancelled","07 08:27:47"]]],[1181,6,2500,[["created","06 18:44:11"],["paid","06 19:22:11"]]],[1188,7,3340,[["created","07 23:23:03"],["paid","07 23:41:03"]]],[1193,6,3510,[["created","06 13:35:38"],["paid","06 13:54:38"]]],[1197,6,4810,[["created","06 12:53:46"],["paid","06 13:02:46"],["cancelled","08 04:02:46"]]],[1202,7,4730,[["created","07 21:14:40"],["paid","07 21:39:40"]]]],rows=[0,0,0],missing=[],extra=[];let total=0;
 for(const [id,day,amount,hist] of src){let last;
 for(const [status,d] of hist){
 const is1193=id===1193&&status==='paid',n=status==='paid'&&id===1068?v.copies:is1193&&v.status==='lost'?0:1;
 total+=n;
 if(n===0)missing.push(id);else if(n>1)extra.push(id+' × '+(n-1));
 if(n)last=is1193&&v.status==='wrong'?'created':status;
 }
 if(last==='paid')rows[day-6]+=amount}
 const dif=rows.map((n,i)=>n-[21520,16980,6500][i]),tests={rows:total===38,keys:!missing.length&&!extra.length,sales:dif.every(x=>!x)};
 tests.all=tests.rows&&tests.keys&&tests.sales;
 const yes=tests[v.gate],bad=yes&&!tests.all;
 return {view:u.stats([['Строк',total,tests.rows?'teal':'red'],['Лишние',extra.join(', ')||'Нет',extra.length?'red':'teal'],['Пропуски',missing.join(', ')||'Нет',missing.length?'red':'teal']])+u.table(['День','Расчёт, ₽','Разница, ₽'],rows.map((x,i)=>[(6+i)+'.03',u.num(x),u.num(dif[i])]),dif.flatMap((x,i)=>x?[i]:[])),
 result:(bad?'Ложный допуск':yes?'Проверка пройдена':'Задержать выдачу')+' · расчёт '+u.num(rows.reduce((x,y)=>x+y))+' ₽',
 why:bad?(!tests.keys?'Условие пропустило нарушение в составе ключей. По такой истории нельзя надёжно считать события.':'Время совпадает, но статус неверен. Проверьте сумму за шестое.'):yes?'У этого файла совпали ключи и результаты всех трёх дней. Можно перейти к публикации.':'Оставьте читателю версию на 10 марта с суммой 47 860 ₽. Для повторной поставки запросите полный файл.',tone:bad?'bad':yes?'ok':'warn'}
 },tests:[[{},'Ложный допуск · расчёт 41 490 ₽'],[{gate:'all'},'Задержать выдачу'],[{copies:1,status:'wrong',gate:'keys'},'Ложный допуск'],[{status:'paid',gate:'sales'},'Ложный допуск · расчёт 45 000 ₽'],[{copies:1,status:'paid',gate:'all'},'Проверка пройдена · расчёт 45 000 ₽'],[{copies:0,status:'paid'},'40 540 ₽']]};
  const questions = {
    q1: {"sec": "idea", "q": "Почему 38 строк не гарантировали успех?", "opts": [["Все статусы одинаковые"], ["Лишняя строка компенсировала пропуск", 1], ["Файл пришёл вовремя"]], "why": "Повтор оплаты 1068 сохранил общее число строк при пропуске оплаты 1193."},
    q2: {"sec": "code", "q": "Какой результат получится после такой операции для 1193?", "opts": [["Ключ пропущенной оплаты", 1], ["Новая оплата"], ["Две лишние строки"]], "why": "Вычитание фактических кратностей из ожидаемых оставляет недостающие события.", "code": "missing = expected - received", "lang": "python"},
    q3: {"sec": "method", "q": "Что останется видимым при исключении до подтверждения?", "opts": [["Половина новой поставки"], ["Нулевая выручка"], ["Предыдущая версия", 1]], "why": "Откат отменит и смену даты, и запись строк."},
    q4: {"sec": "method", "q": "На сколько занизили бы итог при удалении только дубля?", "opts": [["2 860 ₽"], ["3 510 ₽", 1], ["4 460 ₽"]], "why": "Потерянная оплата 1193 составляет 3 510 ₽. Отмена 1017 законно меняет результат."},
    q5: {"sec": "method", "q": "Что проверить после выдачи?", "opts": [["Дату, суммы и права от имени получателя", 1], ["Лишь факт запуска"], ["Только размер архива"]], "why": "Пользователь должен получить правильные данные с согласованными ограничениями доступа."},
    q6: {"sec": "method", "q": "Какой тест добавить к проверке количества?", "opts": [["Ещё один подсчёт строк"], ["Только список заказов"], ["Сверку кратностей ключей в обе стороны", 1]], "why": "Сам заказ 1193 остался. Считать нужно отдельные события и их повторы."}
  };
  window.PAGE = {
    id:"de-15-3", short:"DE-15", title:"Восстановить данные после инцидента", where:"модуль «Дата инженерия», тема 15 «Итоговый проект. Витрина продаж», страница 15.3",
    aiData:"Первая гипотеза звучит так. Магазин передал новую отмену, поэтому сумма упала. Найдите в истории заказ 1017. У него действительно есть отмена 11 марта в 14:57:49. Она должна уменьшить сумму за восьмое на 2 860 ₽. Вы нашли объяснение для одной даты. Объясняет ли оно ещё и ошибку приёмки?",
    scene: {parts, mount, info:"Разбор сбоя и защита", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Откройте предыдущую версию и её дату. В нашем случае на начало 10 марта сумма за три дня равна 47 860 ₽. Таблица открывается. У аналитика есть корректные старые данные и пока нет обещанного обновления. Если заменить дату на сегодняшнюю, эта разница станет незаметна."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Команды терминала", "lang": "text", "code": "python run.py --db case.sqlite --cut 10\npython run.py --db case.sqlite --cut 12 --partial --broken"}, "sample2": {"title": "Команды терминала", "lang": "text", "code": "python run.py --db case.sqlite --cut 12 --partial\npython run.py --db case.sqlite --cut 12 --partial"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\nfrom collections import Counter\nfrom core import run, visible, records, reference\n\nexpected = Counter((i,t) for k,i,t in records(\"manifest.csv\") if k==\"12\")\nreceived = Counter((i,t) for i,_,t in records(\"incident.csv\"))\nmissing = expected - received\nprint(\"Пропуск\", list(missing), \"дубль\", list(received - expected))\nassert expected.total() == received.total() == 38\n\ndb = sqlite3.connect(\":memory:\")\nrun(db, \"10\")\nbefore = visible(db)\nfor reason, options in [(ValueError, {\"broken\": True}),\n                        (RuntimeError, {\"interrupt\": True})]:\n    try:\n        run(db, \"12\", partial=True, **options)\n    except reason as error:\n        print(\"Отказ\", error)\n    else:\n        raise AssertionError(\"Ожидался отказ\")\n    assert visible(db) == before == reference(\"10\")\n    assert db.execute(\"SELECT cut FROM current_cut\").fetchone() == (\"10\",)\n\nchanged = run(db, \"12\", partial=True)\nafter = visible(db)\nassert after == reference(\"12\") and before[:2] == after[:2]\nassert changed == [\"2026-03-08\"]\nassert run(db, \"12\", partial=True) == []\nprint(\"Обновили\", *changed, \"итог\", sum(r[3] for r in after))\ndb.close()", "out": "Пропуск [('1193', '2026-03-06 13:54:38')] дубль [('1068', '2026-03-09 00:09:59')]\nОтказ дубли [1068], пропуски [1193]\nОтказ остановка до подтверждения\nОбновили 2026-03-08 итог 45000"}}, glossary:{"word1": {"t": "Критерий восстановления", "en": "recovery criterion", "d": "Проверяемое условие, при котором получателю снова можно передать результат."}, "word2": {"t": "Составной ключ", "en": "composite key", "d": "Набор полей, совместное значение которых определяет одну запись."}, "word3": {"t": "Кратность", "en": "multiplicity", "d": "Число вхождений конкретного ключа в набор."}, "word4": {"t": "Частичная запись", "en": "partial write", "d": "Обновление только отличающихся итоговых строк."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.zip", "Полный проект с README, SQL, dbt, Airflow, тестами и протоколом"], ["core.py", "Проверка поставки и запись в SQLite"], ["orders.csv", "Реестр заказов с суммами"], ["events-09.csv", "Срез истории на начало 9 марта"], ["events-10.csv", "Срез истории на начало 10 марта"], ["events-12.csv", "Срез истории на начало 12 марта"], ["manifest.csv", "Контрольные пары номера и времени по срезам"], ["expected.csv", "Эталон всех дней"], ["incident.csv", "Повреждённая поставка для разбора"], ["incident.md", "Бланк разбора инцидента"], ["acceptance.md", "Критерии защиты и пример сообщения"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-15-3-sales-recovery.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Восстановить данные после инцидента». Задание — Подготовьте сообщение аналитику после исправления и новый тест на случай, когда ключи совпадают, но статус оплаты 1193 ошибочно равен created. Какой этап проверки должен остановить такую версию? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какое исправление принять». Сравни условия «Оставить прежнее» и «Взять полный файл». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Восстановить данные после инцидента» есть раздел «Чего не найдёт контроль по ключам». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
