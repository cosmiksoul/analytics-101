(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Магазин закрыл день", "В системе оформления получены три заказа. Источник фиксирует сумму перед передачей.", "1017, 1068, 1082", "Сложить заказы", "9 360 ₽", "3 заказа"], ["Магазин делит снимок", "Две строки записаны в первую часть. Заказ 1082 попадёт во вторую.", "3 заказа", "Разнести по файлам", "2 строки и 1 строка", "2 части"], ["Пришёл перечень", "Теперь приёмник знает состав поставки до её открытия. Каждому имени соответствует контрольная сумма.", "manifest.json", "Прочитать files", "part-1 и part-2", "Ожидаем 2"], ["Первая доставка", "Первая часть читается без ошибок. До полного итога не хватает стоимости вазы.", "part-1.csv", "2 860 + 4 460", "7 320 ₽", "Нет part-2"], ["Часть задержалась", "Магазин подтвердил существование второй части. До срока приёма ещё есть время.", "1 из 2 файлов", "Отложить расчёт", "Ждём part-2", "Итог не готов"], ["Вторая доставка", "Теперь оба имени встречаются ровно по одному разу. Сверяем байты до разбора строк.", "part-2.csv", "Сравнить SHA-256", "Байты совпали", "2 из 2"], ["Чтение заказов", "У новой строки номер 1082 и сумма 2 040 ₽. Такого номера в первой части не было.", "Две части", "Проверить номера", "3 разных заказа", "Без повторов"], ["Разрешение расчёта", "Количество и сумма совпали с сообщением магазина. Первый неполный результат не попадал в отчёт.", "7 320 + 2 040", "Сверить с перечнем", "9 360 ₽", "Принято"]];
  const experiment = ["Можно ли обновлять отчёт", "Решите, на какой проверке остановиться. Последний вариант относится к отдельной поставке с собственным перечнем.", ["Часть", "Заказов", "Проверка"], [["Обе части", [["part-1", "2", "Совпала"], ["part-2", "1", "Совпала"]], "Принято 9 360 ₽", "Два файла, три разных заказа и ожидаемый итог."], ["Нет второй", [["part-1", "2", "Есть"], ["part-2", "Неизвестно", "Нет файла"]], "Не публикуем", "Есть 7 320 ₽ из первой части. У источника в перечне остался второй файл."], ["Повтор доставки", [["part-1", "2", "Есть"], ["part-2", "1", "Есть"], ["part-2", "1", "Повтор"]], "Не публикуем", "Три имени вместо двух. При механическом сложении получилось бы 11 400 ₽."], ["Другая кодировка", [["part-1", "2", "Совпала"], ["part-2", "1", "Другие байты"]], "Не публикуем", "Лишних строк нет. Контрольная сумма второй части изменилась после пересохранения."], ["Пустой день", [["zero.json", "0", "Итог источника"], ["zero.csv", "0", "Есть заголовок"]], "Подтверждено 0 ₽", "Для отдельной поставки ожидается один файл без заказов. Он получен полностью."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "5.1";
  const parts = [{"n": "01", "name": "Снимок", "s": [0, 1]}, {"n": "02", "name": "Доставка", "s": [2, 3]}, {"n": "03", "name": "Сверка", "s": [4, 5]}, {"n": "04", "name": "Решение", "s": [6, 7]}];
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
 title:"В какой момент испортилась поставка",
 hint:"Перенесите 200 ₽ между двумя заказами. Добейтесь совпадения всех проверок поставки, затем подключите чеки кассы.",
 controls:[
  ["fault","Что изменилось","move",[["ok","Ничего"],["move","Перенос суммы"],["id","1082 стал 1099"],["encoding","Кодировка второй части"]]],
  ["rub","Перенос из 1082 в 1017",200,0,1000,50,"₽"],
  ["phase","Ошибка возникла","after",[["before","До перечня"],["after","После перечня"]]],
  ["copies","Получено копий второй части",1,0,2,1],
  ["cash","Проверить номера и суммы по кассе",false]
 ],
 render(v,u) {
  const orig=[[[1017,2860],[1068,4460]],[[1082,2040]]];
  const d=v.fault==="move"?v.rub:0;
  const payload=[[[1017,2860+d],[1068,4460]],[[v.fault==="id"?1099:1082,2040-d]]];
  const files=[payload[0],...Array(v.copies).fill(payload[1])], rows=files.flat();
  const total=rows.reduce((t,x)=>t+x[1],0), sent=v.phase==="before"?payload:orig;
  const changed=payload.map((part,i)=>JSON.stringify(part)!==JSON.stringify(sent[i])||(i===1&&v.fault==="encoding"&&v.phase==="after"));
  const corrupt=changed.filter((x,i)=>x&&(i===0||v.copies>0)).length;
  const cash=new Map(orig.flat()), got=new Map(rows);
  const mismatch=[...new Set([...cash.keys(),...got.keys()])].filter(k=>cash.get(k)!==got.get(k));
  const checks=[
   ["Имена",v.copies===1,"частей "+files.length],
   ["Содержимое",!corrupt,"изменено "+corrupt],
   ["Формат",v.fault!=="encoding"||!v.copies,"UTF-8"],
   ["Заказы",rows.length===3&&got.size===3,"строк "+rows.length],
   ["Сумма",total===9360,u.num(total)+" ₽"]
  ];
  if(v.cash) checks.push(["Сверка с кассой",mismatch.length===0,mismatch.join(", ")||"Совпало"]);
  const bad=checks.filter(c=>!c[1]);
  return {
   result:(bad.length?"Отказ":"Проверки пройдены")+". Сумма "+u.num(total)+" ₽, нарушений "+bad.length,
   why:(bad.length?"Первая причина отказа — "+bad[0][0].toLowerCase()+". ":"Выбранные проверки прошли. ")+(v.cash?(mismatch.length?"Номера для сверки "+mismatch.join(", ")+".":"Пары номеров и сумм совпали."):"Сведения кассы ещё не сравнивали.")+" В модели можно рассмотреть каждое условие даже после первого отказа.",
   view:u.table(["Условие","Данные","Итог"],checks.map(([k,pass,n])=>[k,n,pass?"Да":"Нет"]),checks.flatMap((r,i)=>r[1]?[]:[i]))+
    u.bars(files.map((f,i)=>[i?"Часть 2"+(i>1?" · копия":""):"Часть 1",f.reduce((s,r)=>s+r[1],0),changed[i?1:0]?"gold":"teal"])),
   tone:bad.length?"bad":mismatch.length?"warn":"ok"
  };
 },
 tests:[[{},"9360 ₽, нарушений 1"],[{phase:"before"},"Проверки пройдены"],[{phase:"before",cash:true},"нарушений 1"],[{fault:"ok",copies:0},"7320"],[{fault:"ok",copies:2},"11400"],[{fault:"id",cash:true,phase:"after"},"нарушений 2"],[{fault:"encoding",phase:"before"},"нарушений 1"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему после первой доставки в сцене не показали 7 320 ₽?", "opts": [["Обе покупки отменили"], ["По перечню не хватало второй части", 1], ["В файле не было заголовка"]], "why": "Первая часть корректна. В ней два заказа из ожидаемых трёх, их статусы не влияют на приём."},
    q2: {"sec": "code", "q": "Почему здесь сохранены списки имён?", "opts": [["Чтобы видеть повторную доставку", 1], ["Чтобы автоматически исправить кодировку"], ["Чтобы пересчитать суммы"]], "why": "Сортировка сохраняет повторы. К содержимому файлов эта строка не обращается.", "code": "sorted(name for name, _ in parts) != sorted(expected)", "lang": "python"},
    q3: {"sec": "method", "q": "Какая ошибка сохранит число строк, но изменит байты?", "opts": [["Удаление последнего заказа"], ["Добавление копии строки"], ["Замена кодировки слова «Ваза»", 1]], "why": "Смена кодировки оставляет одну запись. Удаление и добавление меняют количество."},
    q4: {"sec": "method", "q": "Что отличает подтверждённый ноль от пустой папки?", "opts": [["Название папки"], ["Назначенный источником нулевой итог и полный комплект", 1], ["Время запуска клиента"]], "why": "Требуется сверка с независимыми сведениями источника. Место и время запуска этого не доказывают."},
    q5: {"sec": "method", "q": "Что пропустит перечень, составленный по ошибочной выборке?", "opts": [["Ошибку фильтра до создания перечня", 1], ["Пропавший после отправки файл"], ["Повторную доставку части"]], "why": "Ошибка уже заложена в ожидаемых значениях. Два других случая обнаружатся при сравнении полученных имён."}
  };
  window.PAGE = {
    id:"de-5-1", short:"DE-05", title:"Полный снимок и контроль поставки", where:"модуль «Дата инженерия», тема 05 «Как получать изменения из источников», страница 5.1",
    aiData:"Возьмём три заказа учебного магазина с датой создания 8 марта. В снимок входят все оформленные заказы, независимо от оплаты. Первая часть содержит 1017 на 2 860 ₽ и 1068 на 4 460 ₽. Во второй лежит заказ 1082 на 2 040 ₽. Источник сообщил, что в комплекте три заказа на 9 360 ₽. У поставки есть обозначение `2026-03-08-v1`.",
    scene: {parts, mount, info:"Проверка поставки", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Если в папке лежит один файл из двух, его можно успешно открыть и сосчитать все строки. Итог будет точным для полученного файла. Но откуда программе знать, что источник собирался прислать ещё один?"},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import csv\nimport hashlib\nimport io\nimport json\nfrom pathlib import Path\nfrom tempfile import TemporaryDirectory\n\nmanifest = json.loads(Path(\"manifest.json\").read_text(encoding=\"utf-8\"))\nempty = json.loads(Path(\"zero.json\").read_text(encoding=\"utf-8\"))\nnames = [\"part-1.csv\", \"part-2.csv\"]\noriginal = [(name, Path(name).read_bytes()) for name in names]\n\ndef validate(parts, control):\n    expected = control[\"files\"]\n    if sorted(name for name, _ in parts) != sorted(expected):\n        raise ValueError(\"состав файлов\")\n    orders = {}\n    for name, raw in parts:\n        spec = expected[name]\n        if hashlib.sha256(raw).hexdigest() != spec[\"sha256\"]:\n            raise ValueError(\"байты файла \" + name)\n        reader = csv.reader(io.StringIO(raw.decode(\"utf-8\"), newline=\"\"), strict=True)\n        if next(reader, []) != [\"id\", \"amount\", \"item\"]:\n            raise ValueError(\"заголовок\")\n        count = 0\n        for key, value, item in reader:\n            key, value = int(key), int(value)\n            if key <= 0 or key in orders or value < 0 or not item.strip():\n                raise ValueError(\"поля заказа\")\n            orders[key] = value\n            count += 1\n        if count != spec[\"rows\"]:\n            raise ValueError(\"число строк\")\n    if (len(orders), sum(orders.values())) != (control[\"rows\"], control[\"total\"]):\n        raise ValueError(\"итог\")\n    return orders\n\none, two = original\ncases = {\n    \"full\": original,\n    \"zero\": [(\"zero.csv\", Path(\"zero.csv\").read_bytes())],\n    \"missing\": [one],\n    \"repeat\": [one, two, two],\n    \"encoding\": [one, (two[0], two[1].decode(\"utf-8\").encode(\"cp1251\"))],\n}\nwith TemporaryDirectory() as tmp:\n    for label, parts in cases.items():\n        try:\n            data = validate(parts, empty if label == \"zero\" else manifest)\n        except (ValueError, csv.Error) as exc:\n            folder = Path(tmp) / \"rejected\" / label\n            folder.mkdir(parents=True)\n            for i, (_, raw) in enumerate(parts):\n                (folder / f\"{i}.csv\").write_bytes(raw)\n            print(label, \"отклонён:\", exc)\n            assert label not in (\"full\", \"zero\") and len(list(folder.iterdir())) == len(parts)\n        else:\n            print(label, \"принят:\", len(data), sum(data.values()))\n            if label == \"zero\":\n                assert data == {}\n            else:\n                assert label == \"full\" and data == {1017: 2860, 1068: 4460, 1082: 2040}", "out": "full принят: 3 9360\nzero принят: 0 0\nmissing отклонён: состав файлов\nrepeat отклонён: состав файлов\nencoding отклонён: байты файла part-2.csv"}}, glossary:{"word1": {"t": "Полный снимок", "en": "Full snapshot", "d": "Все записи в согласованных границах на выбранный момент."}, "word2": {"t": "Манифест", "en": "Manifest", "d": "Сообщение источника с составом поставки и контрольными сведениями."}, "word3": {"t": "Контрольная сумма", "en": "Checksum", "d": "Значение для проверки совпадения полученных байтов с отправленными."}, "word4": {"t": "Кодировка", "en": "Character encoding", "d": "Правило представления текстовых символов байтами."}, "word5": {"t": "Карантин", "en": "Quarantine", "d": "Отдельное место для отклонённых данных на время разбора."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["part-1.csv", "Заказы 1017 и 1068 с общей подписью товаров внутри чека"], ["part-2.csv", "Заказ 1082"], ["manifest.json", "Состав первой поставки и контрольные итоги"], ["zero.json", "Отдельный перечень для пустого дня"], ["zero.csv", "Пустая поставка с обязательным заголовком"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-5-1-snapshot-manifest.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Полный снимок и контроль поставки». Задание — В копии опыта `zero` замените список принятых частей пустым списком, оставив `zero.json` прежним. Затем верните имя `zero.csv`, но передайте вместо содержимого пустую последовательность байтов `b\"\"`. Где остановятся две проверки? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Можно ли обновлять отчёт». Сравни условия «Обе части» и «Пустой день». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Полный снимок и контроль поставки» есть раздел «Чего не гарантирует сверка». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
