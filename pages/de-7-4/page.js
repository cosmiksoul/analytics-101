(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Старый читатель", "Бухгалтерия читает сумму в рублях и добавляет подпись валюты. Сохраняем это ожидаемое значение.", "sales v1", "amount", "Бухгалтерия", "6 500 ₽"], ["Новый запрос", "Мобильному приложению нужна целая сумма в копейках. Умножить число на сто следует один раз.", "6 500 ₽", "Умножить на 100", "paid_kopecks", "650 000 коп."], ["Отдельная база", "В ветке изменяем проект и собираем его в новом файле. Старое подключение пока не трогаем.", "3 заказа", "shop.duckdb", "base", "1 день"], ["Две версии", "Обе модели читают одну основу. Отличаются имя поля и его единица.", "base", "v1 и v2", "Два отчёта", "2 ссылки"], ["Пробная сборка", "dbt строит оба запроса. Пропавшая колонка остановила бы этот шаг.", "dbt build", "report_old", "report_new", "Поля доступны"], ["Проверка чисел", "Тест сравнивает ответы с ожидаемыми суммами и между собой. Ошибка множителя выявится здесь.", "6 500 и 650 000", "pytest", "3 условия", "1 тест"], ["Переход приложения", "Вторая версия уже доступна. После переключения проверяем отображение копеек в рублях.", "v2 · 650 000", "Деление на 100", "Экран", "6 500 ₽"], ["Срок возврата", "Бухгалтерия пока читает первую версию. Её отключение отложено до миграции и проверки всех читателей.", "v1 · 6 500", "Старый отчёт", "Доступ сохранён", "2 версии"]];
  const experiment = ["В каком порядке выпускать изменение", "Выберите порядок и найдите первый шаг, где один из двух отчётов перестал работать или показывает неверную сумму.", ["Шаг", "Бухгалтерия", "Приложение"], [["Сразу заменить v1", [["Исходно", "6 500 ₽", "Не запущено"], ["Убрать amount", "Нет поля", "Не запущено"], ["Включить v2", "Нет поля", "6 500 ₽"]], "Сбой на втором шаге", "Новая версия помогает приложению. Старому запросу по-прежнему нужен столбец amount."], ["Сначала приложение", [["Исходно", "6 500 ₽", "Не запущено"], ["Включить отчёт", "6 500 ₽", "Нет v2"], ["Добавить v2", "6 500 ₽", "6 500 ₽"]], "Сбой на втором шаге", "Новый запрос обогнал создание модели. Поздняя выкладка устранит ошибку, но пользователи уже могли её увидеть."], ["Сменить единицу молча", [["Исходно", "6 500 ₽", "Не запущено"], ["amount в копейках", "650 000 ₽", "Не запущено"], ["Читать копейки", "650 000 ₽", "6 500 ₽"]], "Ошибка в 100 раз", "Столбец доступен, поэтому проверка одного только наличия поля пройдёт."], ["Две версии рядом", [["Исходно", "6 500 ₽", "Не запущено"], ["Добавить v2", "6 500 ₽", "Проверка v2"], ["Переключить", "6 500 ₽", "6 500 ₽"]], "Оба ответа верны", "У отчёта и приложения теперь есть отдельные поля. Если приложение ошибётся в пересчёте, можно будет вернуться к прежней версии."]]];
  const parts = [{"n": "01", "name": "Клиенты", "s": [0, 1]}, {"n": "02", "name": "Разработка", "s": [2, 3]}, {"n": "03", "name": "Проверки", "s": [4, 5]}, {"n": "04", "name": "Переход", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, violet, gold, dim, txt, appear, mark, table, graph}) => {
    if(k===1||k===5||k===6) return table([['Модель','Поле','Значение'],['v1','amount',[6500,mint]],
      ['v2','paid_kopecks',[650000,violet]]],[81,164,119],26,49)+
      appear(k===5?mark(200,216):txt(200,220,k===1?'6 500 × 100':'650 000 ÷ 100',24,blue));
    return graph([[200,36,k===2?'shop.duckdb':'base',k===2?162:122,blue],[98,129,'sales v1',138,mint],
      [302,129,'sales v2',138,k?violet:dim],[98,222,k===7?'6 500 ₽':'report_old',159,k===4?gold:mint],[302,222,k===7?'650 000 коп.':'report_new',159,k===4?gold:k>=3?violet:dim]],
      [[0,1,mint],[0,2,k?violet:null],[1,3,mint],[2,4,k>=3?violet:null]])+
      txt(52,175,'₽',20,mint)+txt(347,175,'коп.',16,violet);
  });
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
 title:"В какой день отчёт останется без таблицы",
 hint:"Сохраните восемь утренних выпусков для обоих читателей. Проверьте перенос начала и конца поддержки двух версий.",
 controls:[
  ["ready","Версия 2 доступна с дня",1,1,8,1],
  ["app","Перевести приложение с дня",2,1,8,1],
  ["finance","Перевести бухгалтерию с дня",6,1,8,1],
  ["retire","Отключить версию 1 с дня",5,1,9,1]
 ],
 render(v,u){
  const days=Array.from({length:8},(_,i)=>i+1),series=[];
  let total=0,issues=[];
  for(const [name,cut] of [["Приложение",v.app],["Бухгалтерия",v.finance]]){
   let missed=0;
   const strip=days.map(d=>{
    const second=d>=cut,ok=second?d>=v.ready:d<v.retire;
    if(!ok){total++;missed++;issues.push([d,name,second?2:1]);}
    return [d+(ok?"":" ×"),ok?(second?"teal":"blue"):"red",ok?"Доступна версия "+(second?2:1):"Нет версии "+(second?2:1)];
   });
   series.push(u.stats([[name,"Доступно "+(8-missed)+" из 8",missed?"red":"teal"]])+u.strip(strip));
  }
  const overlap=days.filter(d=>d>=v.ready&&d<v.retire).length;
  const first=issues.sort((a,b)=>a[0]-b[0])[0];
  return {result:"Пропущено чтений "+total+" из 16 · дней с двумя версиями "+overlap,
    tone:total?"bad":"ok",
    why:(first?"Первый сбой в день "+first[0]+". "+first[1]+" запрашивает недоступную версию "+first[2]+". ":"Обеим программам хватает доступных версий. ")+"Синим показана v1, зелёным v2, крестиком отмечен пропуск. Если отключение назначено на день 9, первая версия работает всю неделю и ещё один день.",
    view:series.join("")};
 },
 tests:[[{},"чтений 1 из 16"],[{retire:7},"чтений 0 из 16"],[{retire:7,ready:4},"чтений 2 из 16"],[{ready:8,retire:1,app:4,finance:4},"чтений 14 из 16"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Приложение уже читает копейки из v2. Бухгалтерия обновит свой запрос на следующей неделе. Почему пока нужна v1?", "opts": [["Бухгалтерия ещё читает рубли из v1", 1], ["Приложение складывает суммы обеих версий"], ["Копейки можно хранить только вместе с рублями"]], "why": "Запрос бухгалтерии ожидает прежнее имя поля и рубли. Если убрать v1 сейчас, этот запрос перестанет работать."},
    q2: {"sec": "code", "q": "Какую версию модели выберет эта ссылка, если latest_version равна 2?", "opts": [["Версию 2"], ["Сразу обе версии"], ["Версию 1", 1]], "why": "Число в аргументе закрепляет конкретную версию независимо от основной.", "code": "{{ ref('sales', v=1) }}", "lang": "python"},
    q3: {"sec": "method", "q": "Какой дефект пропустит проверка только имён и типов?", "opts": [["Удалили столбец amount"], ["Записали копейки вместо рублей", 1], ["Переименовали amount в paid_kopecks"]], "why": "Имя и тип поля не изменились. Чтобы заметить подмену рублей копейками, нужна покупка с известной суммой."},
    q4: {"sec": "method", "q": "Обе версии считают продажи из общей модели base. Если её фильтр пропустит отмену, что покажет сверка рублей с копейками?", "opts": [["Обе суммы могут совпасть после пересчёта и быть неверными", 1], ["Ошибка затронет только новую версию в копейках"], ["Соотношение сумм обязательно изменится"]], "why": "Оба отчёта зависят от общей модели. Отношение сумм может сохраниться, поэтому нужен независимый эталон."},
    q5: {"sec": "method", "q": "Бухгалтерия пользуется месячной выгрузкой. После перехода на v2 согласован срок возврата к v1. Когда можно убрать v1?", "opts": [["Как только сверили суммы первой сборки v2"], ["Когда все известные читатели перешли и истёк срок возврата", 1], ["Когда за сутки не было запросов к старой версии"]], "why": "Нужно учесть редко работающие выгрузки. Одна успешная сборка или короткое наблюдение не подтверждают переход."}
  };
  window.PAGE = {
    id:"de-7-4", short:"DE-07", title:"Как выпустить новую версию витрины", where:"модуль «Дата инженерия», тема 07 «Витрины на SQL и dbt», страница 7.4",
    aiData:"Срез заказов на начало 12 марта даёт 2 040 + 4 460 = 6 500 ₽. Отменённые 2 860 ₽ в оплату не входят. Версия 1 модели `sales` возвращает день и поле `amount` в рублях. Версия 2 возвращает тот же день и `paid_kopecks` в копейках. Для учебного магазина все чеки выражены целым числом рублей.",
    scene: {parts, mount, info:"Смена версии витрины",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Отчёт читает поле `amount`. В нём лежит число 6500, а подпись «₽» добавляет сам отчёт. Переименуйте поле в `paid_kopecks`, и старый запрос не выполнится. Если же оставить имя и умножить число на сто, запрос успешно покажет 650 000 ₽. Такую ошибку заметить бывает труднее."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "select created_day, amount\nfrom {{ ref('sales', v=1) }}"}, "sample2": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install -r requirements.txt\npython project.py\ncd shop_74\ndbt build --profiles-dir .\npython -m pytest -q"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"create table sales_v1(amount int)\")\ndb.execute(\"create table sales_v2(paid_kopecks int)\")\ndb.execute(\"insert into sales_v1 values (6500)\")\ndb.execute(\"insert into sales_v2 values (650000)\")\n\ndef read(sql):\n    try:\n        return db.execute(sql).fetchone()[0]\n    except sqlite3.OperationalError as problem:\n        if \"no such column\" not in str(problem):\n            raise\n        return \"missing\"\n\nfor name, old, new in [\n    (\"replace\", \"sales_v2\", \"sales_v2\"),\n    (\"early\", \"sales_v1\", \"sales_v1\"),\n    (\"unit\", \"(select paid_kopecks as amount from sales_v2)\", \"sales_v2\"),\n    (\"both\", \"sales_v1\", \"sales_v2\"),\n]:\n    rub = read(f\"select amount from {old}\")\n    kop = read(f\"select paid_kopecks from {new}\")\n    valid = (rub, kop) == (6500, 650000)\n    print(name, rub, kop, valid)\n    assert valid == (name == \"both\")", "out": "replace missing 650000 False\nearly 6500 missing False\nunit 650000 650000 False\nboth 6500 650000 True"}}, glossary:{"word1": {"t": "Версия модели", "en": "Model version", "d": "Отдельный доступный вариант модели с собственным интерфейсом для читателей."}, "word2": {"t": "Потребитель", "en": "Consumer", "d": "Приложение, отчёт или процесс, который читает данные."}, "word3": {"t": "Непрерывная интеграция", "en": "Continuous integration", "d": "Практика автоматического запуска сборки и проверок при изменениях проекта."}, "word4": {"t": "Ветка", "en": "Branch", "d": "Отдельная линия изменений кода в системе контроля версий."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.py", "Создаёт папку shop_74 с проектом dbt и учебными данными"], ["requirements.txt", "Проверенные версии для Python 3.11"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-7-4-dbt-release.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как выпустить новую версию витрины». Задание — Измените общий расчёт так, чтобы он ошибочно включал отменённый заказ 1017. Предскажите обе суммы и укажите, какая из трёх проверок pytest сама по себе пропустила бы ошибку. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «В каком порядке выпускать изменение». Сравни условия «Сразу заменить v1» и «Две версии рядом». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как выпустить новую версию витрины» есть раздел «Когда старая версия уже не выражает новую сумму». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
