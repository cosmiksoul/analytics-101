(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Начало смены", "В учёте четыре кофеварки. Сотрудник просит сообщить, когда останется последняя.", "Остаток 4", "Порог 1", "Сигнал на 3-й покупке", "Срок 30 с"], ["Четыре чека", "В учебной записи время от полуночи дано в секундах. После продажи на 590-й секунде остаток нулевой.", "60, 150, 310, 590", "Каждый чек −1", "3, 2, 1, 0", "Продано 4"], ["Суточная задача", "Дожидаемся окончания дня. Все четыре продажи попадут в одну сводку.", "86 400 с", "Публикация 10 с", "Готово в 00:00:10", "1 запуск"], ["Срок бухгалтерии", "До часа ночи остаётся почти час. Третья покупка при этом попала на экран с большой задержкой.", "Покупка на 310-й с", "86 410 − 310", "86 100 с ожидания", "Сводка вовремя"], ["Первая порция", "До границы 300 секунд успели две покупки. Время публикации совпало с моментом третьей продажи.", "Чеки 1 и 2", "Публикация на 310-й с", "На экране 2", "288 стартов в день"], ["Вторая порция", "К 610-й секунде попали ещё две продажи. Если смотреть лишь на итог порции, остаток в одну штуку пропущен.", "Чеки 3 и 4", "Публикация на 610-й с", "Сразу 0", "Задержка 300 с"], ["События по одному", "К третьей покупке обработчик свободен. Через две секунды он покажет остаток в одну штуку.", "Покупка на 310-й с", "Обработка 2 с", "Сигнал на 312-й с", "До срока 28 с"], ["Всплеск нагрузки", "Теперь четыре продажи пришли вместе. Каждая ждёт, пока освободится единственный обработчик.", "4 чека на 60-й с", "По 2 с на чек", "2, 4, 6, 8 с", "Максимум 8 с"]];
  const experiment = ["Как срок меняет выбор режима", "Сравните задержку третьей покупки и самый долгий ответ. Затем отправьте все продажи одновременно и ужесточите срок.", ["Показатель", "Значение", "Срок"], [["Сутки", [["Запусков", "1", "25 ч"], ["Третий чек", "86 100 с", "25 ч"], ["Максимум", "86 350 с", "25 ч"]], "0 из 4 опоздали", "Все продажи видны через десять секунд после полуночи. Полный отчёт готов к часу ночи."], ["Пять минут, 310 с", [["Запусков", "288", "310 с"], ["Третий чек", "300 с", "310 с"], ["Максимум", "300 с", "310 с"]], "0 из 4 опоздали", "Даже третья покупка уложилась в этот предел. Переход через порог нужно проверять внутри порции."], ["Пять минут, 30 с", [["Запусков", "288", "30 с"], ["Третий чек", "300 с", "30 с"], ["Максимум", "300 с", "30 с"]], "3 из 4 опоздали", "Только четвёртая продажа подождала меньше 30 секунд. Её задержка составила 20 секунд."], ["Поток, 30 с", [["Запусков", "1", "30 с"], ["Третий чек", "2 с", "30 с"], ["Максимум", "2 с", "30 с"]], "0 из 4 опоздали", "Две секунды на событие при свободном обработчике. После последней записи процесс продолжает ждать."], ["Все сразу, 5 с", [["Запусков", "1", "5 с"], ["Третий чек", "6 с", "5 с"], ["Максимум", "8 с", "5 с"]], "2 из 4 опоздали", "При одинаковом времени поступления третий и четвёртый чеки проводят часть времени в очереди."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "11.1";
  const parts = [{"n": "01", "name": "Касса", "s": [0, 1]}, {"n": "02", "name": "Сутки", "s": [2, 3]}, {"n": "03", "name": "Пять минут", "s": [4, 5]}, {"n": "04", "name": "Поток", "s": [6, 7]}];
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
  title:'Успеет ли склад увидеть последнюю кофеварку',
  hint:'Поставьте третью покупку на 299-ю секунду. Прибавьте секунду на передачу. Останется ли на экране публикация с остатком в одну штуку?',
  controls:[
    ['mode','Как обновляем','five',[['daily','Раз в сутки'],['five','5 минут'],['one','1 минута'],['now','По одному']]],
    ['third','Третья покупка от полуночи',310,280,320,1,'с'],
    ['delay','Передача третьего чека',0,0,45,1,'с'],
    ['limit','Срок для каждой продажи',30,5,310,5,'с']
  ],
  render(v,u){
    const interval={daily:86400,five:300,one:60,now:0}[v.mode];
    let done=0;
    const times=[60,150,v.third,590], report=times.map((t,i)=>{
      const received=t+(i===2?v.delay:0);
      done=interval?(Math.floor(received/interval)+1)*interval+10:Math.max(done,received)+2;
      return done;
    });
    const elapsed=report.map((t,i)=>t-times[i]);
    const over=elapsed.filter(x=>x>v.limit).length;
    const clock=t=>(t>=86400?'+1 день · ':'')+[Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':');
    const points=Array.from(new Set(report)).map(t=>{
      const idx=report.lastIndexOf(t);
      return [clock(t),'Остаток '+(3-idx)+' шт. · учтено чеков '+(idx+1),idx===2?'gold':'teal'];
    });
    return {
      result:'Третий чек ждёт '+u.num(elapsed[2])+' с · просрочено '+over+' из 4',
      why:'Чек получен в '+clock(v.third+v.delay)+'. '+(report[2]===report[3]?'Две последние покупки вошли в один расчёт. Остаток в одну штуку на экране не появится.':'Единица продержится на экране '+u.num(report[3]-report[2])+' с. ')+(interval?' Стартов за сутки '+86400/interval+'.':' Процесс запущен один раз.'),
      view:u.line(points)+u.bars(elapsed.map((sec,i)=>['Чек '+(i+1),sec,sec>v.limit?'red':'teal',u.num(sec)+' с'])),
      tone:over?'warn':'ok'
    };
  },
  tests:[[{},'Третий чек ждёт 300 с · просрочено 3'],[{third:299},'ждёт 11 с'],[{third:299,delay:1},'ждёт 311 с'],[{mode:'now',delay:29},'ждёт 31 с · просрочено 1'],[{mode:'daily'},'ждёт 86100 с']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене при пятиминутной публикации на экране пропала единица?", "opts": [["Кассир отменил чек"], ["Две продажи попали в одну порцию", 1], ["Четвёртый чек пришёл завтра"]], "why": "Пока ждали вторую публикацию, закончился весь запас. Итоги соседних порций показывают два и ноль."},
    q2: {"sec": "code", "q": "Какую публикацию получит продажа точно на 300-й секунде при интервале 300?", "opts": [["310"], ["300"], ["610", 1]], "why": "Целая часть деления равна единице. Следующая граница 600, публикация ещё через десять секунд.", "code": "done = (t // interval + 1) * interval + 10", "lang": "python"},
    q3: {"sec": "code", "q": "Какой старт выберет обработчик при t = 60 и done = 64?", "opts": [["64", 1], ["60"], ["62"]], "why": "Предыдущая запись занимает его до 64-й секунды. Новая завершится на 66-й.", "code": "done = max(t, done) + 2", "lang": "python"},
    q4: {"sec": "method", "q": "Сколько раз стартует задача каждые пять минут за обычные сутки?", "opts": [["24"], ["288", 1], ["1 440"]], "why": "В каждом из 24 часов 12 интервалов. 1 440 — количество минут."},
    q5: {"sec": "method", "q": "Что проверять для отчёта к часу ночи?", "opts": [["Только скорость одного чека"], ["Число активных процессов"], ["Полноту дня и время готовности", 1]], "why": "Мгновенная обработка нескольких покупок ещё не подтверждает, что все кассы прислали весь день."}
  };
  window.PAGE = {
    id:"de-11-1", short:"DE-11", title:"Когда нужен поток событий", where:"модуль «Дата инженерия», тема 11 «События и потоковая обработка», страница 11.1",
    aiData:"На складе осталось четыре кофеварки. Каждая покупка уменьшает остаток на одну штуку. За первые десять минут нового дня прошли четыре продажи. От полуночи до них прошло 60, 150, 310 и 590 секунд. Начальник смены попросил обновлять остаток после каждой покупки максимум за 30 секунд. На третьей продаже нужно предупредить, что осталась одна кофеварка.",
    scene: {parts, mount, info:"Когда нужен поток", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Касса закрыла чек в 00:05:10. Если остаток на экране изменился в 00:10:10, для сотрудника склада прошло пять минут. К утру продажа уже давно будет в сводке. Один расчёт успел к одному сроку и опоздал к другому."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "DAY = 86400\nsales = [60, 150, 310, 590]  # секунды после полуночи\n\n\ndef replay(times, interval):\n    done = 0\n    delays = []\n    for t in times:\n        if interval:\n            # Продажа в точности на границе уйдёт в следующую порцию.\n            done = (t // interval + 1) * interval + 10\n        else:\n            done = max(t, done) + 2\n        delays.append(done - t)\n    starts = DAY // interval if interval else 1\n    return starts, delays\n\n\nfor times, mode, deadline in [\n    (sales, DAY, 90000), (sales, 300, 310), (sales, 300, 30),\n    (sales, 0, 30), ([60] * 4, 0, 5)\n]:\n    starts, delays = replay(times, mode)\n    print(mode or \"поток\", starts, delays,\n          \"просрочено\", sum(d > deadline for d in delays))\n\nassert replay(sales, 300) == (288, [250, 160, 300, 20])\nassert replay([60] * 4, 0) == (1, [2, 4, 6, 8])\nassert replay(sales, DAY)[1][0] == 86350", "out": "86400 1 [86350, 86260, 86100, 85820] просрочено 0\n300 288 [250, 160, 300, 20] просрочено 0\n300 288 [250, 160, 300, 20] просрочено 3\nпоток 1 [2, 2, 2, 2] просрочено 0\nпоток 1 [2, 4, 6, 8] просрочено 2"}}, glossary:{"word1": {"t": "Задержка обновления", "en": "Update latency", "d": "Время от события до появления его результата у получателя."}, "word2": {"t": "Пакетная обработка", "en": "Batch processing", "d": "Запуск вычисления над конечной порцией входных записей."}, "word3": {"t": "Поток событий", "en": "Event stream", "d": "Последовательность сообщений, у которой могут постоянно появляться новые записи."}, "word4": {"t": "Очередь", "en": "Queue", "d": "Записи, которые уже поступили и ждут своей обработки."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-11-1-stream-or-batch.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Когда нужен поток событий». Задание — Сдвиньте третью продажу с 310-й секунды на 299-ю. Какую задержку теперь даст ей расписание с интервалом в пять минут? Успеет ли склад увидеть единицу? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как срок меняет выбор режима». Сравни условия «Сутки» и «Все сразу, 5 с». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Когда нужен поток событий» есть раздел «Как отличить предупреждение от защиты остатка». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
