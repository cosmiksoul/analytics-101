(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Срок", "Календарь заранее называет утра, когда нужен отчёт. На этой неделе суббота исключена.", "7 дат", "Минус суббота", "6 обязательных", "Срок 08:00"], ["Понедельник", "Все части поступили вовремя. Проверенная сумма доступна за пять минут до открытия отчёта.", "07:40", "Расчёт до 07:55", "Успех", "1 из 1"], ["Вторник", "Файл поступил после срока. Верный итог к началу встречи прочитать было нельзя.", "08:04", "Расчёт до 08:12", "Опоздание", "1 из 2"], ["Среда", "Три точки подтвердили отсутствие оплат. Контрольная сумма тоже равна нулю.", "3 из 3", "0 ₽ = 0 ₽", "Готово в 07:50", "2 из 3"], ["Четверг", "Суммы совпали, но одна торговая точка ещё не ответила. Пока не публикуем отчёт.", "2 из 3", "07:45", "Нет комплекта", "2 из 4"], ["Пятница", "Файл за пятницу не пришёл. Оставляем пятницу в календаре и отмечаем пропуск. Считать, что продаж не было, нельзя.", "Ожидаются 3", "Нет описи", "Задержка", "2 из 5"], ["Суббота", "По субботам команда не ждёт отчёта. Субботу пропускаем и в числителе, и в знаменателе.", "Нет срока", "Исключить дату", "Без тревоги", "2 из 5"], ["Воскресенье", "К 07:59 аналитик видит проверенный итог. Делим число дней, когда отчёт был готов вовремя, на число дней, когда его ждали.", "3 успеха", "Разделить на 6", "Итог недели", "50%"]];
  const experiment = ["Как изменится оценка при другом сроке", "Выберите срок и период. Решите, изменился ли опыт читателя или только правило подсчёта.", ["Показатель", "Значение"], [["Неделя к 08:00", [["Обязательных дат", "6"], ["Успехов", "3"], ["Неудач", "3"]], "50%", "Не прошли вторник, четверг и пятница. Подтверждённый ноль среды засчитан."], ["Неделя к 08:15", [["Обязательных дат", "6"], ["Успехов", "4"], ["Неудач", "2"]], "66,7%", "Вторник стал успешным по новому сроку. Недостающие части эта поправка не восстановила."], ["Последние три календарных дня", [["Обязательных дат", "2"], ["Успехов", "1"], ["Неудач", "1"]], "50% к 08:00", "С пятницы по воскресенье есть одна пропажа и один успех. Такой же процент за неделю получен на другом числе наблюдений."], ["Без календаря выходных", [["Дат в расчёте", "7"], ["Успехов", "3"], ["Тревог", "4"]], "42,9% к 08:00", "Суббота дала лишнюю тревогу. Обещания опубликовать отчёт в это утро не было."]]];
  const parts = [{"n": "01", "name": "Условия", "s": [0, 1]}, {"n": "02", "name": "Время", "s": [2, 3]}, {"n": "03", "name": "Полнота", "s": [4, 5]}, {"n": "04", "name": "Итог", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, dim, rail, navy, each, path, dot, txt, appear, track, mark}) => {
    const wins=[1,3,7], count=wins.filter(i=>i<=k).length;
    return path('M87 149A113 113 0 0 1 313 149',rail,16)+
      (count?track('M87 149A113 113 0 0 1 '+(200-113*Math.cos(Math.PI*count/6))+' '+(149-113*Math.sin(Math.PI*count/6)),mint,0,16):'')+
      txt(200,109,count+' / 6',30,mint)+txt(200,141,'за неделю',16,dim)+
      each(['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],(d,i)=>{
        const x=38+i*54;
        return txt(x,233,d,15,dim)+(i===5?txt(x,199,'–',22,dim):i>=k?dot(x,199,12,rail,navy):
          appear(mark(x,199,wins.includes(i+1)),i*.05));
      });
  }, [2,4,5]);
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
 title:"К какому сроку готов утренний отчёт",
 hint:"Расширьте календарь до четырёх недель. Проверьте, как на долю повлияют субботы и насколько изменится оценка при другом сроке.",
 controls:[
  ["weeks","Окно оценки",1,1,4,1,"нед."],
  ["time","Срок готовности","480",[["465","07:45"],["475","07:55"],["480","08:00"],["495","08:15"]]],
  ["sat","Ошибочно считать субботу обязательной",false],
  ["target","Целевая доля",95,75,100,5,"%"]
 ],
 render(v,u){
  const days=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
  let ok=0,required=0,late=0,absent=0,complete=0;
  const blocks=[];
  for(let w=0;w<v.weeks;w++){
   const latest=w===v.weeks-1;
   const cells=days.map((d,i)=>{
    const scheduled=i!==5||v.sat;
    const ready=latest?[475,492,470,465,null,null,479][i]:i===5?null:460;
    if(!scheduled)return [d+" —","muted","Не требуется"];
    required++;
    if(ready===null){absent++;return [d+" ×","red","Нет поставки"];}
    if(latest&&i===3){complete++;return [d+" ×","red","Две части из трёх"];}
    if(ready>+v.time){late++;return [d+" !","gold","Опоздание"];}
    ok++;return [d+" ✓","teal","Успех"];
   });
   blocks.push(u.strip(cells));
  }
  const needed=Math.ceil(required*v.target/100),met=ok>=needed;
  return {result:"Успехов "+ok+" из "+required+" · "+u.num(ok*100/required,1)+"%",
   tone:met?"ok":"bad",
   why:"При цели "+v.target+"% нужно хотя бы "+needed+" успешных дат. "+(met?"Цель достигнута.":"Не хватает "+(needed-ok)+".")+" Последняя полоса показывает неделю 2–8 марта. "+(v.sat?"Каждая суббота дала ложную тревогу.":"Прочерк означает свободный день."),
   view:blocks.join("")+u.stats([["Опоздания",late,"gold"],["Неполные",complete,"red"],["Нет поставки",absent,"red"]])};
 },
 tests:[[{},"3 из 6 · 50,0%"],[{weeks:4},"21 из 24 · 87,5%"],[{weeks:4,sat:true},"21 из 28 · 75,0%"],[{time:"495"},"4 из 6"],[{time:"465"},"0 из 6"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "В среду к 07:50 все точки сообщили нулевые продажи, контрольная сумма совпала. В пятницу до 08:00 поставки не было. Почему засчитали только среду?", "opts": [["В пятницу магазин не ждал отчёт"], ["Нулевые дни исключают из проверки срока"], ["В среду ноль подтверждён всеми точками", 1]], "why": "Пятница обязательна, но сведений нет. В среду контроль и все части согласованы."},
    q2: {"sec": "method", "q": "За неделю была просрочка во вторник и подтверждённый ноль в среду. В пятницу поставки нет. Какой обязательный день выпадет из расчёта, если считать долю успехов по полученным файлам?", "opts": [["Пятница без файла", 1], ["Вторник с опозданием"], ["Среда с нулевой суммой"]], "why": "В фактической таблице нет записи пятницы. Нулевая сумма и опоздание записаны явно."},
    q3: {"sec": "code", "q": "Последняя отметка received_at появилась минуту назад. Что это подтверждает?", "opts": [["Все точки отчитались за новый период"], ["Поступила как минимум одна запись", 1], ["Новый расчёт уже доступен пользователю"]], "why": "По последней отметке видно, когда поступила хотя бы одна запись. Все ли точки отчитались и доступна ли сводка аналитику, проверяют отдельно.", "code": "max(received_at)", "lang": "python"},
    q4: {"sec": "method", "q": "За 24 дня команда должна подготовить 24 отчёта. Сколько минимум нужно сдать вовремя, чтобы достичь цели в 95%?", "opts": [["22"], ["24"], ["23", 1]], "why": "Если успеть в 23 дня из 24, получится 95,8%. Если успеть только в 22 дня, доля опустится ниже 95%."},
    q5: {"sec": "method", "q": "Из шести обязательных отчётов три были готовы к 08:00. Во вторник полный отчёт появился в 08:12, в четверг недоставало одной части, в пятницу поставки не было. Как изменится результат при сроке 08:15?", "opts": [["Станет 4 из 6", 1], ["Станет 6 из 6"], ["Останется 3 из 6"]], "why": "Вторник теперь подходит, но четверг и пятница по-прежнему не прошли проверку полноты."}
  };
  window.PAGE = {
    id:"de-9-1", short:"DE-09", title:"Когда отчёту можно доверять", where:"модуль «Дата инженерия», тема 09 «Качество данных и разбор инцидентов», страница 9.1",
    aiData:"В учебную неделю со 2 по 8 марта отчёт нужен каждое утро, кроме субботы. Даты на этой странице обозначают **утро выдачи**. Например, в воскресенье 8 марта аналитик открывает итог за субботу 7 марта. Календарь выпуска может отличаться от календаря продаж.",
    scene: {parts, mount, info:"Готовность отчёта к сроку",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Если поставщик подтвердил, что все точки закрыли смену и оплат не было, ноль помогает аналитику понять результат дня. Если отчёт заменил отсутствующее значение нулём, та же цифра скрыла сбой. Различить эти случаи по одному числу на экране невозможно."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install -r requirements.txt\npython project.py\ncd shop_91\npython heartbeat.py 5\ndbt source freshness --profiles-dir .\npython heartbeat.py 45\ndbt source freshness --profiles-dir .\npython heartbeat.py 90\ndbt source freshness --profiles-dir ."}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\ncreate table calendar(day int primary key, required int, expected int);\ninsert into calendar values\n (2,1,3),(3,1,3),(4,1,3),(5,1,3),(6,1,3),(7,0,0),(8,1,3);\ncreate table deliveries(day int primary key, received text, ready text,\n parts int, amount int, control int);\ninsert into deliveries values\n (2,'07:40','07:55',3,300,300),\n (3,'08:04','08:12',3,400,400),\n (4,'07:34','07:50',3,0,0),\n (5,'07:30','07:45',2,600,600),\n (8,'07:50','07:59',3,800,800);\n\"\"\")\ndef score(limit, first=2):\n    rows = db.execute(\"\"\"\n        select day, case when parts = expected and amount = control\n                           and received <= ready and ready <= ?\n                    then 1 else 0 end as ok\n        from calendar left join deliveries using(day)\n        where required=1 and day>=? order by day\n    \"\"\", (limit, first)).fetchall()\n    n = sum(ok for _, ok in rows)\n    print(limit, rows, f\"{n}/{len(rows)}\", f\"{n/len(rows):.1%}\")\n    return n, len(rows)\n\nassert score(\"08:00\") == (3,6)\nassert score(\"08:15\") == (4,6)\nassert score(\"08:00\",6) == (1,2)", "out": "08:00 [(2, 1), (3, 0), (4, 1), (5, 0), (6, 0), (8, 1)] 3/6 50.0%\n08:15 [(2, 1), (3, 1), (4, 1), (5, 0), (6, 0), (8, 1)] 4/6 66.7%\n08:00 [(6, 0), (8, 1)] 1/2 50.0%"}}, glossary:{"word1": {"t": "Показатель уровня сервиса", "en": "Service level indicator", "d": "Измеримая характеристика качества услуги с точки зрения читателя."}, "word2": {"t": "Целевой уровень сервиса", "en": "Service level objective", "d": "Согласованное значение показателя для выбранного периода."}, "word3": {"t": "Свежесть источника", "en": "Source freshness", "d": "Время с последнего поступления данных по выбранному полю."}, "word4": {"t": "Контрольная сумма", "en": "Control total", "d": "В этом примере независимо полученная сумма оплат для сверки."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.py", "Создаёт папку shop_91 с проектом dbt и учебными данными"], ["requirements.txt", "Проверенные версии для Python 3.11"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-9-1-delivery-slo.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Когда отчёту можно доверять». Задание — В четверг последняя точка прислала нулевую часть в 07:56. Повторный расчёт завершён в 08:01. Пересчитайте долю успешных утр при сроках 08:00 и 08:15. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Как изменится оценка при другом сроке». Сравни условия «Неделя к 08:00» и «Без календаря выходных». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Когда отчёту можно доверять» есть раздел «Когда порог меняет смысл показателя». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
