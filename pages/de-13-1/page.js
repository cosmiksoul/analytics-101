(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Исходные оплаты", "Владелец создаёт таблицу и запрос, который сворачивает покупки в итог за день.", "Две покупки", "Группировка по дню", "6 500 ₽", "1 строка"], ["Запись", "Загрузчик вставляет две оплаты. Операция чтения ему не требуется.", "de13_loader", "INSERT", "2 строки", "Принято"], ["Читатель", "Аналитик получает доступ к схеме и право читать итог.", "de13_reader", "SELECT daily", "2 оплаты", "6 500 ₽"], ["Прежняя работа", "Читатель остался в группе поддержки. Её права наследуются.", "de13_support", "SELECT receipt", "Видны коды", "Лишнее право"], ["Прямой отзыв", "Убрали прямую выдачу. Группа всё ещё открывает исходные строки.", "REVOKE SELECT", "Группа осталась", "2 строки", "Не помогло"], ["Смена назначения", "Убираем ненужное членство после проверки обязанностей.", "Читатель", "REVOKE de13_support", "Только daily", "Путь закрыт"], ["Отрицательный тест", "Под читателем обращаемся к исходной таблице. Ловим именно ошибку прав.", "SELECT receipt", "Проверка прав", "Отказ", "42501"], ["Положительный тест", "Дневной итог по-прежнему читается. Полезный доступ сохранён.", "SELECT daily", "2 оплаты", "6 500 ₽", "Готово"]];
  const experiment = ["Что разрешено читателю", "Проследите, каким путём приходит право читать подробности. Во всех вариантах есть доступ к схеме и представлению.", ["Проверка", "Результат"], [["Есть группа", [["Прямой SELECT", "Нет"], ["Поддержка", "Да"], ["Чтение receipt", "2 строки"], ["Чтение daily", "6 500 ₽"]], "Лишний доступ", "Членство даёт доступ даже без прямой выдачи."], ["Два пути", [["Прямой SELECT", "Да"], ["Поддержка", "Да"], ["Чтение receipt", "2 строки"], ["Чтение daily", "6 500 ₽"]], "Потребуются два изменения", "Одного отзыва будет недостаточно. Оставшееся разрешение продолжит действовать."], ["Только прямой", [["Прямой SELECT", "Да"], ["Поддержка", "Нет"], ["Чтение receipt", "2 строки"], ["Чтение daily", "6 500 ₽"]], "Нужен отзыв SELECT", "Группы больше нет, но разрешение выдали напрямую."], ["Только итог", [["Прямой SELECT", "Нет"], ["Поддержка", "Нет"], ["Чтение receipt", "Отказ"], ["Чтение daily", "6 500 ₽"]], "Совпало с матрицей", "Исходные строки закрыты, представление остаётся доступным."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "13.1";
  const parts = [{"n": "01", "name": "Роли", "s": [0, 1]}, {"n": "02", "name": "Объекты", "s": [2, 3]}, {"n": "03", "name": "Ошибка", "s": [4, 5]}, {"n": "04", "name": "Сверка", "s": [6, 7]}];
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
 title:'Соберите права аналитика',hint:'У читателя всегда есть SELECT на daily. Все три пробы выполняются заново и не меняют таблицу.',
 controls:[['schema','Открыть схему',true],['support','Наследовать права поддержки',true],['direct','Читать оплаты по личному разрешению',true],['insert','Добавлять оплаты',false]],
 render(v,u){
 const paths=[v.support&&'поддержка',v.direct&&'личное право'].filter(Boolean),r=!!paths.length,ok=v.schema;
 const entries=[['Итог',true,true,'6 500 ₽'],['Детали',r,false,'2 кода'],['Запись',v.insert,false,'Можно добавить']];
 const wrong=entries.flatMap(([,yes,need],i)=>(yes&&ok)!==need?[i]:[]);
 return {view:u.flow([['Схема',ok?'USAGE':'Закрыта',ok?'teal':'red'],['Оплаты',paths.join(' + ')||'Путей нет',r?'gold':'teal']])+u.table(['Проба','Нужно','Получили'],entries.map(([name,yes,need,val])=>[name,need?'Видно':'Отказ',yes&&ok?val:'Отказ']),wrong),
 result:'Совпало '+(3-wrong.length)+' из 3'+(!ok?' · пропал отчёт':r?' · видны коды':v.insert?' · открыта запись':' · доступ настроен'),
 why:!ok?'Закрытая схема блокирует все три пробы. Верните USAGE и проверьте, какие разрешения по-прежнему действуют.':r?'Подробности открывает '+(paths.length===2?'каждый из двух путей по отдельности.':v.support?'группа поддержки. Личного права уже нет.':'личное разрешение. Группа уже не участвует.'):v.insert?'Проверьте третью строку. Читатель с INSERT может дописать покупку.':'Проверка чтения прошла для отчёта. Обе попытки обратиться прямо к таблице получили отказ.',
 tone:wrong.length?'bad':'ok'}
 },tests:[[{},'Совпало 2 из 3'],[{direct:false},'видны коды'],[{support:false,direct:false},'3 из 3'],[{schema:false},'пропал отчёт'],[{insert:true},'1 из 3']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему первый отзыв не помог?", "opts": [["Осталось наследуемое право", 1], ["В таблице две записи"], ["Сумма слишком мала"]], "why": "Путь через роль поддержки продолжал действовать."},
    q2: {"sec": "code", "q": "Что меняет команда внутри транзакции?", "opts": [["Владельца"], ["Текущую роль", 1], ["Содержимое представления"]], "why": "Последующие запросы выполняются с правами выбранной роли.", "code": "SET LOCAL ROLE de13_reader;", "lang": "python"},
    q3: {"sec": "method", "q": "Какой отказ засчитать при проверке чтения?", "opts": [["Нет такой таблицы"], ["Прервано соединение"], ["Недостаточно прав", 1]], "why": "Остальные ошибки мешают проверить нужное условие."},
    q4: {"sec": "method", "q": "Почему отдельно пробуют чтение daily?", "opts": [["Чтобы подтвердить доступ к нужным данным", 1], ["Чтобы создать роль"], ["Чтобы загрузить оплату"]], "why": "Если закрыть всё, отрицательные проверки пройдут, а аналитик останется без отчёта."},
    q5: {"sec": "method", "q": "Что меняется при добавлении RETURNING amount к вставке?", "opts": [["Больше ничего не нужно"], ["Понадобится право читать amount", 1], ["Станет доступна вся база"]], "why": "Возвращение значения требует разрешения на чтение соответствующего столбца."}
  };
  window.PAGE = {
    id:"de-13-1", short:"DE-13", title:"Кто может прочитать витрину", where:"модуль «Дата инженерия», тема 13 «Доступ, хранение и восстановление», страница 13.1",
    aiData:"Разделим работу между тремя ролями. Владелец создаёт таблицу и представление. Загрузчик записывает новые оплаты. Читатель запрашивает итог. Проверять будем только эти операции в отдельной учебной схеме. Список ожиданий есть в `matrix.csv`.",
    scene: {parts, mount, info:"Доступ к витрине", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"У магазина есть таблица с двумя оплатами за 8 марта. В ней видны суммы 4 460 и 2 040 ₽ и два учебных кода покупателей. Вы хотите выдать читателю одну строку с датой, числом покупок и суммой 6 500 ₽. Изменять исходные строки ему тоже незачем."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "GRANT USAGE ON SCHEMA de13 TO de13_reader;\nGRANT SELECT ON de13.daily TO de13_reader;"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "REVOKE SELECT ON de13.receipt FROM de13_reader;\nSET LOCAL ROLE de13_reader;\nSELECT current_user, count(*) FROM de13.receipt;\nRESET ROLE;"}, "sample3": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT has_schema_privilege('de13_reader', 'de13', 'USAGE') AS use_schema,\n       has_table_privilege('de13_reader', 'de13.daily', 'SELECT') AS report,\n       has_table_privilege('de13_reader', 'de13.receipt', 'SELECT') AS details;"}, "sample4": {"title": "Команды терминала", "lang": "text", "code": "psql -X -v ON_ERROR_STOP=1 -d shop -f access.sql"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "direct = {\"daily\"}\ngroups = {\"support\": {\"receipt\"}}\nmember = {\"support\"}\n\ndef visible():\n    return direct.union(*(groups[name] for name in member))\n\nprint(\"До\", sorted(visible()))\ndirect.discard(\"receipt\")\nprint(\"Прямой отзыв\", sorted(visible()))\nassert \"receipt\" in visible()\nmember.remove(\"support\")\nprint(\"Без группы\", sorted(visible()))\nassert visible() == {\"daily\"}", "out": "До ['daily', 'receipt']\nПрямой отзыв ['daily', 'receipt']\nБез группы ['daily']"}}, glossary:{"word1": {"t": "Роль", "en": "role", "d": "Субъект, которому PostgreSQL может назначить права на объекты."}, "word2": {"t": "Владелец", "en": "owner", "d": "Роль, которая управляет созданным объектом и его разрешениями."}, "word3": {"t": "Схема", "en": "schema", "d": "Именованное пространство для таблиц, представлений и других объектов базы."}, "word4": {"t": "Представление", "en": "view", "d": "Сохранённый запрос, к результату которого обращаются как к таблице."}, "word5": {"t": "Отрицательная проверка", "en": "negative test", "d": "Тест, который подтверждает отказ при определённом действии по ожидаемой причине."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["access.sql", "Проверки PostgreSQL в транзакции с откатом"], ["matrix.csv", "Ожидаемые права после исправления"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-13-1-view-roles.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Кто может прочитать витрину». Задание — В Python добавьте прямое разрешение на чтение receipt читателю, оставьте группу и уберите только членство. Что ещё придётся изменить, чтобы вернуться к матрице? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что разрешено читателю». Сравни условия «Есть группа» и «Только итог». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Кто может прочитать витрину» есть раздел «Может ли итог раскрыть покупателя». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
