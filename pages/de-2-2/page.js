(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Один снимок", "На начало 12 марта в файле есть два оплаченных заказа и одна отмена. Пока функция складывает всё.", "3 заказа", "Сумма всех строк", "9 360 ₽", "Ошибка"], ["Проверка разницы", "Убираем из суммы отмену и получаем контрольный ответ раньше, чем меняем программу.", "9 360 ₽", "− 2 860 ₽", "6 500 ₽", "Эталон"], ["Новая ветка", "Ветка для работы над фильтром пока ссылается на ту же исходную версию.", "main", "git switch -c fix/paid", "fix/paid", "1 коммит"], ["Фильтр", "На диске уже исправленная функция и новый тест. Git ещё не знает, что вы собираетесь сохранить.", "sales.py", "status == paid", "6 500 ₽", "Тест прошёл"], ["Неполный индекс", "Добавили лишь функцию. В выводе сравнения нет ни строки про проверку.", "2 файла", "git add sales.py", "Только функция", "1 из 2"], ["Дополняем", "Теперь в подготовленном снимке есть пример с отменой. Выгрузку оставили за пределами репозитория.", "check.py", "git add check.py", "Функция и тест", "2 из 2"], ["Обсуждение", "Ветка содержит один новый коммит. К сравнению прилагаем сумму и команду для проверки.", "fix/paid", "Сравнение с main", "−2 860 ₽", "6 500 ₽"], ["Обратный коммит", "В локальном опыте возвращаем ошибочный фильтр. Уже записанный отчёт при этом не менялся.", "6 500 ₽ на диске", "git revert", "Код даёт 9 360 ₽", "Файл прежний"]];
  const experiment = ["Какой снимок останется в Git", "На диске всегда есть исправление, новый тест и выгрузка. Сравните варианты подготовки коммита. В последнем опыте правило игнорирования ещё не добавили.", ["Файл", "В индексе"], [["Только код", [["sales.py", "новый"], ["check.py", "нет"], ["orders.csv", "нет"]], "Проверка потеряна", "Сумма верна, но коллега не получит пример для проверки."], ["С тестом", [["sales.py", "новый"], ["check.py", "да"], ["orders.csv", "нет"]], "Можно обсуждать", "Обе части изменения попадут в историю. Отдельная выгрузка не нужна."], ["Только тест", [["sales.py", "старый"], ["check.py", "да"], ["orders.csv", "нет"]], "Тест упадёт", "Сохранённая версия сложит 9 360 ₽, когда проверка требует 6 500 ₽."], ["Всё подряд", [["sales.py", "новый"], ["check.py", "да"], ["orders.csv", "да"]], "Лишняя выгрузка", "Перед сохранением проверьте список путей. В этом опыте выгрузка попала в индекс вместе с кодом."]]];
  const parts = [{"n": "01", "name": "Сумма", "s": [0, 1]}, {"n": "02", "name": "Правка", "s": [2, 3]}, {"n": "03", "name": "Индекс", "s": [4, 5]}, {"n": "04", "name": "Проверка", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, gold, red, dim, rail, navy, path, dot, txt, badge, appear, track, table}) => {
    const staged=k===4?1:k>=5?2:0, reverted=k===7;
    return txt(22,30,'main',18,blue,112,'start')+path('M38 61H365',rail,2,'4 5')+
      dot(38,61,8,blue,navy)+(k<2?'':k<6?
        path('M38 71V109H75',mint,2)+badge(133,109,116,'fix/paid',mint):
        track('M38 61C116 61 90 124 176 124H'+(reverted?355:257),mint)+txt(152,88,'fix/paid',16,mint))+
      (k>=6?dot(257,124,8,mint)+txt(257,93,'commit',16,mint):'')+
      (reverted?dot(355,124,8,gold)+txt(355,93,'revert',16,gold):'')+
      (k<3||k>5?appear(txt(200,192,k===0||reverted?'9 360 ₽':'6 500 ₽',31,k===0||reverted?red:mint)+
      txt(200,232,reverted?'Результат кода':k?'Ожидаем':'Все заказы',17,dim)):
      table([['Файл','В индексе'],['sales.py',[staged?'да':'нет',staged?mint:gold]],['check.py',[staged===2?'да':'нет',staged===2?mint:gold]]],[180,156],152,35));
  }, [0]);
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
 title:"Чей тест пройдёт после коммита",
 hint:"Выберите, что запустил автор и что он подготовил к коммиту. Найдите случай, когда автор видит успех, а коллега получает ошибку.",
 controls:[
  ["live","В рабочей папке","paid",[["paid","Только paid"],["all","Все строки"]]],
  ["stage","В индексе","all",[["all","Прежняя функция"],["paid","Исправленная функция"]]],
  ["test","Добавить check.py в индекс",true],
  ["cut","Вход для теста","12",[["10","На 10 марта"],["12","На 12 марта"]]]
 ],
 render(v,u){
  const rows=[[2860,v.cut==="10"],[4460,true],[2040,true]];
  const amount=mode=>rows.reduce((s,[a,paid])=>s+(mode==="all"||paid?a:0),0);
  const expected=v.cut==="12"?6500:9360;
  const mark=(n,has=true)=>!has?"Нет теста":n===expected?"Пройден":"Ошибка";
  const style=(n,has=true)=>!has?"muted":n===expected?"teal":"red";
  const a=amount(v.live),b=amount(v.stage);
  return {view:u.stats([["Автор · "+mark(a),u.num(a)+" ₽",style(a)],["Коллега · "+mark(b,v.test),u.num(b)+" ₽",style(b,v.test)]])+
   u.code("git diff --cached\n"+(v.stage==="all"?"  sales.py без изменений":"+ sales.py   if status == 'paid'")+"\n"+(v.test?"+ check.py   assert total(rows) == "+expected:"  check.py остался у автора")),
   result:"У автора — "+mark(a).toLowerCase()+". У коллеги — "+mark(b,v.test).toLowerCase()+".",
   why:!v.test?"Коллега может запустить функцию, но в переданной версии отсутствует проверка.":v.cut==="10"?"Оба варианта складывают все три оплаты. Этот вход не различает версии. Выберите срез с отменой.":a!==b?"Коммит возьмёт текст из индекса. Сравните его с файлом на диске до следующего запуска.":b===expected?"Оба проверяют один и тот же фильтр на снимке с отменой.":"В обеих копиях в сумму попала отмена на 2 860 ₽.",
   tone:!v.test||v.cut==="10"?"warn":a===expected&&b===expected?"ok":"bad"};
 },
 tests:[[{},"У коллеги — ошибка"],[{stage:"paid"},"У коллеги — пройден"],[{test:false},"нет теста"],[{live:"all",stage:"paid"},"У автора — ошибка"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Нужно передать правку и тест. Из трёх файлов sales.py, check.py и orders.csv вы добавили в индекс только sales.py. Чего не хватает в будущем коммите?", "opts": [["Проверки из check.py", 1], ["Данных из orders.csv"], ["Исправления из sales.py"]], "why": "Выбрали только функцию. Новый файл с проверкой ещё лежал в рабочей копии."},
    q2: {"sec": "code", "q": "Что показывает эта команда перед коммитом?", "opts": [["Разницу рабочей копии и индекса"], ["Разницу индекса и последнего коммита", 1], ["Все правки с момента последнего коммита"]], "why": "Команда сравнивает подготовленные изменения с последним коммитом. Правки, внесённые после git add и ещё не добавленные в индекс, здесь не видны.", "code": "git diff --cached", "lang": "python"},
    q3: {"sec": "method", "q": "Старая функция складывает все заказы, новая — только оплаченные. Какая строка в тесте даст разные итоги?", "opts": [["Оплата на 4 460 ₽"], ["Оплата на 2 040 ₽"], ["Отмена на 2 860 ₽", 1]], "why": "Без отмены обе версии на этих данных совпадут."},
    q4: {"sec": "method", "q": "После git add sales.py вы поправили ещё одну строку. Как включить её в обычный git commit?", "opts": [["Ещё раз выполнить git add sales.py", 1], ["Проверить файл через git diff"], ["Выполнить git diff --cached перед коммитом"]], "why": "В индексе осталась предыдущая версия. Обе команды diff только показывают различия. Ещё один git add обновит версию в индексе."},
    q5: {"sec": "method", "q": "Коллега получил копию файла с итогом 6 500 ₽. Что будет с этой копией, если в проекте отменить исправление через git revert?", "opts": [["В ней вернётся сумма 9 360 ₽"], ["В ней останется 6 500 ₽", 1], ["В ней обнулится итог"]], "why": "Обратный коммит меняет отслеживаемые файлы проекта. Копия отчёта у читателя живёт отдельно."}
  };
  window.PAGE = {
    id:"de-2-2", short:"DE-02", title:"Изменение кода в Git", where:"модуль «Дата инженерия», тема 02 «Рабочая среда инженера», страница 2.2",
    aiData:"Коллега просит показать исправление и короткий тест на случай отмены. На вашем компьютере рядом лежат выгрузка `orders.csv`, функция `sales.py` и новый тест `check.py`. Если передать только функцию, коллега не увидит, на чём вы её проверяли. Если приложить полную выгрузку, в истории проекта останутся данные, для которых она не предназначена.",
    scene: {parts, mount, info:"Изменение кода в Git",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В отчёте из урока 1.1 сумма 9 360 ₽ была верной до отмены заказа 1017. В нашем файле отмена уже есть. Откуда тогда взялась прежняя сумма? Оказывается, функция складывает стоимость всех заказов, в том числе отменённых."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Фрагмент на Python", "lang": "python", "code": "def total(rows):\n    return sum(amount for status, amount in rows)"}, "sample2": {"title": "Команды терминала", "lang": "text", "code": "git add sales.py .gitignore\ngit commit -m \"Сложить заказы за день\"\ngit switch -c fix/paid"}, "sample3": {"title": "Команды терминала", "lang": "text", "code": "git status --short\ngit diff\ngit add sales.py check.py\ngit diff --cached\ngit commit -m \"Учитывать только оплаченные заказы\"\ngit diff main...HEAD"}, "sample4": {"title": "Команды терминала", "lang": "text", "code": "git show :sales.py\ngit show HEAD:sales.py"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "rows = [(\"cancelled\", 2860), (\"paid\", 4460), (\"paid\", 2040)]\n\ndef before(rows):\n    return sum(amount for status, amount in rows)\n\ndef after(rows):\n    return sum(amount for status, amount in rows if status == \"paid\")\n\nold, new = before(rows), after(rows)\nprint(\"До\", old, \"после\", new, \"убрали\", old - new)\nassert (old, new, old - new) == (9360, 6500, 2860)", "out": "До 9360 после 6500 убрали 2860"}}, glossary:{"word1": {"t": "Коммит", "en": "commit", "d": "Сохранённый снимок проекта со сведениями об авторе и месте в истории."}, "word2": {"t": "Репозиторий", "en": "repository", "d": "Хранилище объектов и ссылок Git."}, "word3": {"t": "Рабочая копия", "en": "working tree", "d": "Файлы проекта в том виде, в котором вы их редактируете."}, "word4": {"t": "Ветка", "en": "branch", "d": "Именованный указатель на коммит, который сдвигается при продолжении истории ветки."}, "word5": {"t": "Индекс", "en": "staging area", "d": "Подготовленное содержимое следующего коммита."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["check.py", "Проверка для ручного опыта после создания sales.py"], ["review.md", "Описание изменения для коллеги"], ["git_lab.py", "Автономный опыт с веткой, индексом и обратным коммитом"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-2-2-git-review.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Изменение кода в Git». Задание — Добавьте в набор ещё одну строку со статусом cancelled и суммой 900 ₽. Что должно измениться в описании проверки? Как изменится ответ, если вместо неё добавить оплату на 900 ₽? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какой снимок останется в Git». Сравни условия «Только код» и «Всё подряд». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Изменение кода в Git» есть раздел «Код вернулся. А отчёт?». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
