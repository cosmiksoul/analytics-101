(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Чек на вазу", "Надёжный пример начинается с независимой суммы кассы. По этому номеру можно проверить обе версии.", "1082", "Чек", "2 040 ₽", "1 позиция"], ["Старая запись", "Первая схема обещает целые рубли. Валюта и единица указаны отдельно.", "v1 · RUB", "ruble", "2040", "Совпало"], ["Новое свойство", "В файл добавлено имя терминала. Обязательные значения сохранились, а читатель выбирает поля по имени.", "terminal", "Допустимо", "2040", "Принимаем"], ["Пропало поле", "Вместо amount появилось total. У читателя больше нет необходимого свойства.", "amount → total", "Проверка схемы", "Нет amount", "Карантин"], ["Тихая смена единиц", "Название и тип прежние, а число выросло в сто раз. Описание структуры пока подходит.", "v1 · ruble", "2040 → 204000", "Целое число", "Тип подходит"], ["Сверка с чеком", "Контроль кассы по-прежнему содержит 2 040 ₽. Новая запись первой версии не проходит сверку.", "204 000 ₽", "Сравнить с 2 040 ₽", "Лишние 201 960 ₽", "Карантин"], ["Явная версия", "Поставщик прислал вторую версию с полем единицы kopeck. Для этой записи контроль переводим в копейки.", "v2 · kopeck", "2 040 × 100", "204 000 коп.", "Совпало"], ["Две модели", "Бухгалтерия продолжает читать рубли. Мобильный отчёт уже читает копейки и показывает ту же цену.", "amount_rub", "amount_kop", "Одна цена", "2 040 ₽"]];
  const experiment = ["Что делать с записью", "Выберите изменение и определите, где оно обнаружится. Для всех вариантов проверяем один контрольный заказ 1082.", ["Поле", "Ожидаем", "Получили"], [["Добавили terminal", [["amount", "2040", "2040"], ["terminal", "Необязательно", "desk2"]], "Принять v1", "Читатель выбирает поля по имени. Дополнительное свойство разрешено договором."], ["Переименовали amount", [["amount", "2040", "Нет"], ["total", "Не задано", "2040"]], "Карантин на входе", "Нет обязательного имени. Совпадающее значение другой колонки не подтверждает её смысл."], ["Изменили только число", [["unit", "ruble", "ruble"], ["amount", "2040", "204000"]], "Карантин после сверки", "Структура подходит, но цена в рублях завышена в сто раз."], ["Прислали v2", [["version", "2", "2"], ["unit", "kopeck", "kopeck"], ["amount", "204000", "204000"]], "Принять как v2", "Новая комбинация согласована. Значение подходит второй модели, старую она не заменяет."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "9.2";
  const parts = [{"n": "01", "name": "Образец", "s": [0, 1]}, {"n": "02", "name": "Структура", "s": [2, 3]}, {"n": "03", "name": "Смысл", "s": [4, 5]}, {"n": "04", "name": "Переход", "s": [6, 7]}];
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
 title:"Какую проверку пройдёт новый чек",
 hint:"Для 1068 перейдите на вторую версию. Сначала оставьте старое число. Найдите случай, когда структура верна, а цена ошибочна.",
 controls:[
  ["id","Контрольный заказ","1082",[["1082","1082 · ваза"],["1068","1068 · текстиль"]]],
  ["version","Версия в файле","1",[["1","v1"],["2","v2"]]],
  ["unit","Подпись единицы","ruble",[["ruble","Рубли"],["kopeck","Копейки"]]],
  ["scale","Число относительно исходной цены в рублях","1",[["1","× 1"],["10","× 10"],["100","× 100"],["1000","× 1 000"]]],
  ["field","Изменение полей","same",[["same","Без изменений"],["terminal","+ terminal"],["renamed","total вместо amount"]]]
 ],
 render(v,u){
  const rub=v.id==="1082"?2040:4460;
  const v2=v.version==="2",expectedUnit=v2?"kopeck":"ruble";
  const value=rub*Number(v.scale),hasField=v.field!=="renamed";
  const row={version:Number(v.version),order_id:Number(v.id),currency:"RUB",unit:v.unit,[hasField?"amount":"total"]:value};
  if(v.field==="terminal")row.terminal="desk2";
  const shape=hasField&&expectedUnit===row.unit;
  const kop=value*(v2?1:100),diff=kop-100*rub,match=shape&&diff===0;
  const state=!hasField?"Нет amount":!shape?"Неверная единица":!match?"Расхождение с чеком":v2?"Принято в v2":"Принято в v1";
  return {result:state+(shape?" · "+u.num(kop/100,2)+" ₽":" · карантин"),
    tone:match?"ok":"bad",
    why:!hasField?"Ключ total не заменяет обязательное имя amount.":!shape?"Для версии "+v.version+" нужна единица "+expectedUnit+". До сравнения сумм загрузка не дошла.":!match?"Схема подходит, но расхождение с кассой составляет "+u.num(Math.abs(diff)/100,2)+" ₽. Поставку откладываем.":"Чек и единица совпали. На выходе "+(v2?"amount_kop":"amount_rub")+" = "+value+"."+(v.field==="terminal"?" terminal читается как дополнительное поле.":""),
    view:u.code(JSON.stringify(row,null,2))+u.flow([["Схема",shape?"Верна":"Отказ",shape?"teal":"red"],["Сверка",!shape?"Пропущена":match?"Совпало":"Ошибка",!shape?"muted":match?"teal":"red"],["Выдача",match?"Да":"Нет",match?"teal":"muted"]])};
 },
 tests:[[{},"Принято в v1 · 2040,00 ₽"],[{version:"2"},"Неверная единица"],[{id:"1068",version:"2",unit:"kopeck"},"Расхождение с чеком · 44,60 ₽"],[{id:"1068",version:"2",unit:"kopeck",scale:"100"},"Принято в v2 · 4460,00 ₽"],[{field:"renamed"},"Нет amount"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене запись с числом 204000 прошла проверку типа?", "opts": [["Тип целого не фиксирует единицу", 1], ["Все цены всегда растут"], ["Код RUB означает копейки"]], "why": "Это допустимое целое. Код валюты общий для рублей и копеек, а сам рост суммы не доказывает изменения цены."},
    q2: {"sec": "method", "q": "Какая замена несовместима с обязательным полем amount?", "opts": [["Добавили необязательный terminal"], ["Переименовали amount в total", 1], ["Переставили свойства объекта"]], "why": "При чтении по имени порядок не важен. После переименования нужного свойства больше нет."},
    q3: {"sec": "code", "q": "Что проверяет настройка контракта dbt в примере?", "opts": [["Готовность бухгалтерии"], ["Стоимость чека по кассе"], ["Колонки и объявленные типы модели", 1]], "why": "Смысл суммы проверяет отдельный запрос к эталону, а переход согласуют владельцы.", "code": "contract={'enforced':true}", "lang": "python"},
    q4: {"sec": "method", "q": "Когда значение 204000 правильно для вазы?", "opts": [["В версии 2 с единицей kopeck", 1], ["При любом целочисленном поле"], ["В первой версии с единицей ruble"]], "why": "Кассовые 2 040 ₽ дают ровно 204 000 копеек. Для первой версии нужна сумма в рублях."},
    q5: {"sec": "method", "q": "Что делать с подозрительной поставкой до подтверждения?", "opts": [["Автоматически разделить все суммы на сто"], ["Сохранить её отдельно с причиной остановки", 1], ["Стереть исходный файл"]], "why": "До подтверждения нет основания менять единицы. Исходные строки понадобятся для разбора и повторной сверки."}
  };
  window.PAGE = {
    id:"de-9-2", short:"DE-09", title:"Контракт с поставщиком", where:"модуль «Дата инженерия», тема 09 «Качество данных и разбор инцидентов», страница 9.2",
    aiData:"По договору одна поставка содержит оплаченные заказы за день создания. Срез составляем на начало 12 марта по последнему событию строго до этой границы. Заказ 1017 уже отменён. Остаются два номера. У 1082 ожидаем 2 040 ₽, у 1068 — 4 460 ₽. Ожидаемая сумма по файлу равна 6 500 ₽.",
    scene: {parts, mount, info:"Контракт с поставщиком", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Поле `amount` в базе имеет целый тип. По нему можно решить, как хранить значение, но невозможно определить, за что заплатил покупатель и в каких единицах измерена сумма. В том же формате могут прийти цена одной штуки, сумма позиций до скидки или итог чека."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Структура JSON", "lang": "text", "code": "{\"version\":1,\"order_id\":1082,\"currency\":\"RUB\",\"unit\":\"ruble\",\"amount\":2040}"}, "sample2": {"title": "Конфигурация YAML", "lang": "text", "code": "- name: amount_kop\n  data_type: bigint\n  description: Kopecks"}, "sample3": {"title": "Команды Bash", "lang": "bash", "code": "python -m pip install -r requirements.txt\npython project.py\ncd shop_92\ndbt build --profiles-dir ."}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import json\n\nreference = {1082: 2040, 1068: 4460}\nbase = json.loads('{\"version\":1,\"order_id\":1082,\"currency\":\"RUB\",'\n                  '\"unit\":\"ruble\",\"amount\":2040}')\n\ndef verify(row):\n    if not set(base) <= row.keys():\n        return \"schema\"\n    version = row[\"version\"]\n    if type(version) is not int or version not in (1, 2):\n        return \"schema\"\n    unit, factor = (\"ruble\", 1) if version == 1 else (\"kopeck\", 100)\n    if row[\"currency\"] != \"RUB\" or row[\"unit\"] != unit:\n        return \"schema\"\n    key, amount = row[\"order_id\"], row[\"amount\"]\n    if type(key) is not int or key < 1 or type(amount) is not int or amount < 0:\n        return \"schema\"\n    if key not in reference or amount != reference[key] * factor:\n        return \"control\"\n    return f\"v{version}\"\n\nrenamed = base.copy()\nrenamed[\"total\"] = renamed.pop(\"amount\")\nfor case, row, result in [\n    (\"extra\", base | {\"terminal\": \"desk2\"}, \"v1\"),\n    (\"renamed\", renamed, \"schema\"),\n    (\"wrong unit\", base | {\"unit\": \"kopeck\"}, \"schema\"),\n    (\"silent\", base | {\"amount\": 204000}, \"control\"),\n    (\"new\", base | {\"version\": 2, \"unit\": \"kopeck\", \"amount\": 204000}, \"v2\"),\n]:\n    print(case, verify(row))\n    assert verify(row) == result", "out": "extra v1\nrenamed schema\nwrong unit schema\nsilent control\nnew v2"}}, glossary:{"word1": {"t": "Контракт данных", "en": "Data contract", "d": "Соглашение о структуре, смысле, сроках и порядке изменения набора."}, "word2": {"t": "Контракт модели", "en": "Model contract", "d": "Описание имён и типов столбцов, которым должен соответствовать результат модели."}, "word3": {"t": "Карантин", "en": "Quarantine", "d": "Отдельное хранение непроверенной поставки с указанием причины остановки."}, "word4": {"t": "Контрольный пример", "en": "Reference example", "d": "Проверочный вход с заранее известным ожидаемым ответом."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["project.py", "Создаёт папку shop_92 с проектом dbt и учебными данными"], ["requirements.txt", "Проверенные версии для Python 3.11"], ["v1.schema.json", "Входная схема одной записи, версия 1"], ["v2.schema.json", "Входная схема одной записи, версия 2"], ["contract.md", "Договорённости и правила перехода"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-9-2-supplier-contract.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Контракт с поставщиком». Задание — Поставщик второй версии передал по 1082 число 204000, а по 1068 — 4460. Обе записи помечены kopeck. Рассчитайте сумму файла в рублях и найдите ошибочный номер. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что делать с записью». Сравни условия «Добавили terminal» и «Прислали v2». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Контракт с поставщиком» есть раздел «Почему нельзя автоматически делить на сто». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
