(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Два магазина", "Шесть покупок лежат в одном минутном окне. Прочитаем их по очереди, сохраняя сумму отдельно по каждому ключу.", "А и Б", "По три чека", "6 покупок", "Одно окно"], ["Первые две записи", "По первой продаже каждого магазина попало в состояние. Следующее событие снова относится к А.", "А 100, Б 70", "Сложение по ключу", "А 100, Б 70", "170 ₽"], ["Третий чек", "К продажам А добавляется 40. Оба ключа понадобятся и после остановки.", "А 100, Б 70", "А +40", "А 140, Б 70", "210 ₽"], ["Контрольная точка", "Запоминаем позицию вместе с суммами. Возвращаться нужно к четвёртому чеку.", "Обработано 3", "Снимок А и Б", "А 140, Б 70", "Далее чек 4"], ["Разрыв", "После ещё двух продаж программа останавливается. Эти изменения уже попали во внешний журнал.", "Б +60, А +20", "Сбой после 5", "А 160, Б 130", "В журнале 290 ₽"], ["Восстановление", "В памяти снова обе суммы после трёх записей. Содержимое внешнего журнала осталось прежним.", "Точка после 3", "Восстановить ключи", "А 140, Б 70", "В журнале 290 ₽"], ["Повторное чтение", "Повторяем четвёртый и пятый чеки и впервые берём шестой. Окно складывается верно.", "60, 20, 50", "По ключам", "А 160, Б 180", "Итого 340 ₽"], ["Сверка журнала", "Отдельный приёмник включил повторные записи ещё раз. По номерам можно искать их в журнале.", "290 + 130", "Сравнить с 340", "420 ₽", "Лишние 80 ₽"]];
  const experiment = ["Сколько чеков пройдут дважды", "Передвиньте сбой и измените частоту сохранения. Проверьте, совпадает ли правильная сумма окна с суммой всех внешних записей.", ["Показатель", "Значение", "Единица"], [["Через 3, сбой на 5", [["Повторы", "4, 5", "Номера"], ["Окно", "340", "₽"], ["Журнал", "420", "₽"]], "Два повтора", "От последнего успешного сохранения прошли две покупки на 60 и 20 ₽."], ["Через 2, сбой на 5", [["Повторы", "5", "Номер"], ["Окно", "340", "₽"], ["Журнал", "360", "₽"]], "Один повтор", "Четвёртая покупка уже вошла в сохранённое состояние. Повторилась только пятая на 20 ₽."], ["Через 3, сбой на 3", [["Повторы", "Нет", "Номера"], ["Окно", "340", "₽"], ["Журнал", "340", "₽"]], "Итоги совпали", "Сбой произошёл сразу после успешного сохранения. У журнала не было повторных записей именно в этом опыте."], ["Через 6, сбой на 5", [["Повторы", "1–5", "Номера"], ["Окно", "340", "₽"], ["Журнал", "630", "₽"]], "Пять повторов", "Первая контрольная точка ещё не появилась. Внешний журнал получил повторно 290 ₽."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "11.4";
  const parts = [{"n": "01", "name": "Вход", "s": [0, 1]}, {"n": "02", "name": "Сохранение", "s": [2, 3]}, {"n": "03", "name": "Сбой", "s": [4, 5]}, {"n": "04", "name": "Сверка", "s": [6, 7]}];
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
  title:'Откуда продолжать расчёт после остановки',
  hint:'Поставьте интервал в два чека и сбой после пятого. Оставьте последнее сохранение незавершённым и найдите три повторных чтения.',
  controls:[
    ['every','Интервал в чеках',3,1,6,1],
    ['crash','Сбой после чека №',5,1,6,1],
    ['pending','Последнее сохранение не завершилось',false],
    ['mode','Вернуть','both',[['both','Обе части'],['pos','Только позицию'],['state','Только суммы']]],
    ['protect','Журнал принимает номер один раз',false]
  ],
  render(v,u){
    const amounts=[100,70,40,60,20,50];
    const last=Math.floor(v.crash/v.every)*v.every, saved=Math.max(0,last-(v.pending?v.every:0));
    const next=v.mode==='state'?v.crash:saved;
    const sum=(from,to,k)=>amounts.reduce((n,x,i)=>n+(i>=from&&i<to&&(k===2||i%2===k)?x:0),0);
    const a=[0,1].map(k=>sum(0,v.mode==='pos'?v.crash:saved,k)+sum(next,6,k));
    const extra=sum(next,v.crash,2), journal=340+(v.protect?0:extra);
    const sequence=amounts.map((x,i)=>['№ '+(i+1),i<saved?'teal':i<next?'red':i<v.crash?'gold':'blue',(i%2?'Б':'А')+' · '+x+' ₽ · '+(i<saved?'сохранён':i<next?'пропуск':i<v.crash?'повтор':'первое чтение')]);
    return {
      result:'Повторов '+(v.crash-next)+' · окно '+(a[0]+a[1])+' ₽ · журнал '+journal+' ₽',
      why:(saved?'Готовая точка после чека '+saved+'. ':'До остановки нет готовой точки. ')+(next===6?'Новых чеков нет. ':'Продолжим с чека '+(next+1)+'. ')+
        (a[0]+a[1]!==340?'Вход и суммы взяты из разных моментов.':journal!==340?'Окно сошлось, но внешний получатель снова принял '+extra+' ₽.':'Оба итога верны в этом запуске.'),
      view:u.strip(sequence)+u.line([['Сохранено','Чеков '+saved+' · А '+sum(0,saved,0)+' ₽, Б '+sum(0,saved,1)+' ₽','teal'],['До сбоя','Чеков '+v.crash+' · '+sum(0,v.crash,2)+' ₽','gold'],['Прочтём ещё',next<6?amounts.slice(next).join(' + ')+' ₽':'Ничего','blue']])+
        u.table(['Магазин','После сбоя','Эталон'],[['А',a[0],160],['Б',a[1],180]]),
      tone:a[0]+a[1]!==340?'bad':journal===340?'ok':'warn'
    };
  },
  tests:[[{},'Повторов 2 · окно 340 ₽ · журнал 420 ₽'],[{every:2,pending:true},'Повторов 3 · окно 340 ₽ · журнал 460 ₽'],[{every:2,pending:true,mode:'state'},'Повторов 0 · окно 220 ₽'],[{every:2,pending:true,mode:'pos',protect:true},'окно 460 ₽ · журнал 340 ₽'],[{crash:3},'Повторов 0']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Какие суммы возвращаются в память в сцене?", "opts": [["160 и 130"], ["140 и 70", 1], ["160 и 180"]], "why": "Последняя завершённая точка сделана после третьего чека. Перед аварией в памяти уже были другие значения."},
    q2: {"sec": "code", "q": "Зачем нужна отдельная копия словаря?", "opts": [["Чтобы заморозить значения на момент сохранения", 1], ["Чтобы удалить все покупки"], ["Чтобы сразу посчитать файл журнала"]], "why": "При сохранении ссылки на тот же словарь последующие прибавления изменили бы старую версию. Значения у нас простые числа.", "code": "saved = (pos, sums.copy())", "lang": "python"},
    q3: {"sec": "method", "q": "Почему при правильном итоге окна в журнале 420 ₽?", "opts": [["Окно потеряло магазин Б"], ["Сумма чеков была 420 ₽"], ["Журнал принял два повтора", 1]], "why": "В журнал дважды попали покупки на 60 и 20 ₽. Они уже были записаны до аварии."},
    q4: {"sec": "method", "q": "При каком условии можно вернуться к позиции источника?", "opts": [["Если осталось имя темы"], ["Если источник сохранил нужную часть истории", 1], ["Если известна только сумма"]], "why": "Восстановленному оператору нужны сами записи после сохранённой позиции. Имя темы и старый итог их не заменяют."},
    q5: {"sec": "method", "q": "В чём преимущество более частых успешных контрольных точек?", "opts": [["Обычно меньше работы приходится повторять", 1], ["Можно забыть о внешнем приёмнике"], ["Источник больше не нужен"]], "why": "Сокращается расстояние до последнего сохранения. Приёмник и возможность чтения источника требуют отдельных проверок."}
  };
  window.PAGE = {
    id:"de-11-4", short:"DE-11", title:"Состояние потока во Flink", where:"модуль «Дата инженерия», тема 11 «События и потоковая обработка», страница 11.4",
    aiData:"Магазин А продал товары на 100, 40 и 20 ₽. В магазине Б было три покупки на 70, 60 и 50 ₽. Записи приходят по очереди, первой поступила продажа магазина А. На всех чеках стоит время внутри одной минуты. После её завершения ожидаем две строки на 160 и 180 ₽, вместе 340 ₽.",
    scene: {parts, mount, info:"Состояние во Flink", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Положим на стол шесть чеков. На третьем остановимся и запишем промежуточную сумму по каждому магазину. Если позже придётся восстановить расчёт по этой записи, продолжать нужно с четвёртого чека. Сумма и место в очереди имеют смысл вместе."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "events = [(\"A\", 100), (\"B\", 70), (\"A\", 40), (\"B\", 60), (\"A\", 20), (\"B\", 50)]\n\n\ndef recover(every, crash_after):\n    sums = {\"A\": 0, \"B\": 0}\n    pos, reads, repeats = 0, 0, []\n    saved = (0, sums.copy())\n    writes = []\n    while pos < len(events):\n        key, amount = events[pos]\n        sums[key] += amount\n        writes.append((pos, amount))  # Внешний журнал без защиты от повтора.\n        reads += 1\n        pos += 1\n        if pos % every == 0:\n            saved = (pos, sums.copy())\n        if reads == crash_after:\n            offset, state = saved\n            repeats = list(range(offset + 1, pos + 1))\n            pos, sums = offset, state.copy()\n    return repeats, sums, sum(amount for _, amount in writes)\n\n\nfor args in [(3, 5), (2, 5), (3, 3), (6, 5)]:\n    repeated, result, external = recover(*args)\n    print(*args, repeated, result[\"A\"], result[\"B\"], external)\n    assert result == {\"A\": 160, \"B\": 180}\nassert recover(3, 5)[2] == 420", "out": "3 5 [4, 5] 160 180 420\n2 5 [5] 160 180 360\n3 3 [] 160 180 340\n6 5 [1, 2, 3, 4, 5] 160 180 630"}}, glossary:{"word1": {"t": "Оператор", "en": "Operator", "d": "Шаг потоковой обработки, например сложение покупок по магазину."}, "word2": {"t": "Состояние", "en": "State", "d": "Сведения, которые обработчик переносит с одного события на следующее."}, "word3": {"t": "Контрольная точка", "en": "Checkpoint", "d": "Согласованная запись состояния задания и прогресса его входов."}, "word4": {"t": "Барьер", "en": "Checkpoint barrier", "d": "Служебная отметка в потоке, которая помогает согласовать сохранение состояния нескольких операторов."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["Recovery.java", "Оконная сумма в Apache Flink с разовым сбоем и сверкой двух магазинов после перезапуска."], ["recovery.txt", "Протокол локального запуска Flink 2.1.1 под Java 17."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-11-4-flink-state.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Состояние потока во Flink». Задание — Вычислите `recover(4, 3)`. Успела ли сохраниться первая точка? Какие номера будут прочитаны повторно и сколько покажет внешний журнал? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Сколько чеков пройдут дважды». Сравни условия «Через 3, сбой на 5» и «Через 6, сбой на 5». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Состояние потока во Flink» есть раздел «Когда восстановление невозможно». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
