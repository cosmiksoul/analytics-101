(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Товар на экране", "Клиент открыл карточку по известному номеру. Вернём свойства одного товара вместе.", "Номер 1", "Документ товара", "Белая воронка", "1 карточка"], ["Корзина", "Те же номера товаров пригодятся как содержимое записи покупателя. Чтобы найти корзину, нужен её собственный ключ.", "cart:17", "Значение по ключу", "Товары 1 и 2", "2 позиции"], ["Семейства", "Отдельно представим признаки товара и наличие по складам. Карточке нужны только общие свойства.", "Строка товара 1", "Семейство свойств", "Цвет белый", "1 семейство"], ["Поиск по цвету", "Менеджер знает цвет и ищет все подходящие номера. Сравним столбец и документы.", "4 карточки", "Цвет белый", "1, 2, 4", "3 товара"], ["Граф", "Из воронки есть две рекомендации. Каждую направленную ссылку хранит одна пара номеров.", "Товар 1", "Первый переход", "2 и 3", "2 соседа"], ["Ещё один шаг", "К чайнику пришли двумя путями. В выдаче у него останется одна строка с расстоянием два.", "Товары 2 и 3", "Второй переход", "4 и 4", "1 новый номер"], ["Возврат", "Из чайника есть ссылка к исходной карточке. Остановим обход по глубине и исключим саму воронку.", "Товар 4", "Ссылка к 1", "Выдача 2, 3, 4", "3 рекомендации"], ["Подтверждение", "Номер операции связываем с заказом. При повторе сверяем уже принятую сумму и получателя платежа.", "Два подтверждения", "Один номер операции", "Одна запись оплаты", "Сверить сумму"]];
  const experiment = ["Какой ответ нужен прямо сейчас", "Выберите запрос. Посмотрите, что придётся найти и какое условие требуется для правильного результата.", ["Операция", "Ключ или вход", "Ответ"], [["Корзина", [["Открыть", "cart:17", "1 и 2"], ["Добавить", "Версия 5", "Версия 6"]], "Условная запись", "Если с двух устройств пришла запись для версии 5, второе изменение нужно проверить заново."], ["Белые товары", [["Столбец", "colour", "1, 2, 4"], ["Документ", "attrs", "1, 2, 4"]], "3 совпадения", "Обе формы дали один ответ. Поиск по признаку отличается от чтения по номеру корзины."], ["Переходы", [["Шаг 1", "Товар 1", "2, 3"], ["Шаг 2", "Товары 2 и 3", "4"], ["Шаг 3", "Товар 4", "Снова 1"]], "3 новых товара", "У чайника два пути, а возврат к воронке не должен добавлять её в рекомендации."], ["Платёж", [["Первое сообщение", "Номер P7", "Записать"], ["Повтор", "Тот же P7", "Сверить"]], "Одна операция", "Уникальность номера защищает локальную запись. Внешнее списание сверяют независимо."]]];
  const labels = ["На входе", "Действие", "На выходе"];
  const lessonNum = "12.4";
  const parts = [{"n": "01", "name": "Карточка", "s": [0, 1]}, {"n": "02", "name": "Другие чтения", "s": [2, 3]}, {"n": "03", "name": "Связи", "s": [4, 5]}, {"n": "04", "name": "Оплата", "s": [6, 7]}];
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
  title:'До каких товаров можно дойти по ссылкам',
  hint:'Начните с воронки. Сколько путей приведёт к чайнику за два перехода? Добавьте прямую ссылку и проверьте кратчайший путь.',
  controls:[
    ['start','Начальная карточка','1',[['1','Воронка'],['2','Фильтры'],['3','Кувшин'],['4','Чайник']]],
    ['depth','Максимум переходов',2,1,4,1],
    ['direct','Добавить переход 1 → 4',false],
    ['back','Оставить переход 4 → 1',true]
  ],
  render(v,u){
    const start=+v.start, labels=['','Воронка','Фильтры','Кувшин','Чайник'];
    const edges=[[1,2],[1,3],[2,4],[3,4]];
    if(v.direct)edges.push([1,4]);
    if(v.back)edges.push([4,1]);
    let paths=[[start]], routes=[], dist={};
    for(let d=1;d<=v.depth;d++){
      paths=paths.flatMap(p=>edges.filter(([a])=>a===p[p.length-1]).map(([,b])=>p.concat(b)));
      for(const path of paths){
        const id=path[path.length-1];
        if(id!==start&&!dist[id])dist[id]=d;
        routes.push(path);
      }
    }
    const ids=Object.keys(dist).map(Number), points=[[0,0],[112,23],[31,91],[193,91],[112,159]];
    const curves=['M99 34 L47 78','M125 34 L177 78','M44 102 L96 146','M180 102 L128 146','M112 40 L112 139','M129 159 C264 159 264 23 133 23'];
    const graph='<svg role="img" aria-label="Связи товаров" viewBox="0 0 248 183" style="display:block;width:100%;max-width:330px;margin:auto"><defs><marker id="de124tip" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5 Z" fill="var(--ink-2)"/></marker></defs>'+
      edges.map(([a,b],i)=>'<path d="'+curves[a===4?5:i]+'" stroke="var(--ink-2)" fill="none" stroke-width="1.7" marker-end="url(#de124tip)"/>').join('')+
      points.slice(1).map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="16" fill="var(--paper)" stroke="'+(start===i+1?'var(--ink)':dist[i+1]?'var(--accent)':'var(--line)')+'" stroke-width="'+(start===i+1?4:2)+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="15" fill="var(--ink)">'+(i+1)+'</text>').join('')+'</svg>';
    const k=routes.filter(p=>p[p.length-1]===4).length;
    const rows=ids.map(id=>[id+' · '+labels[id],dist[id],routes.filter(p=>p[p.length-1]===id).length]);
    return {
      result:'Товаров '+ids.length+' · путей '+routes.length+' · из них к чайнику '+k,
      why:'Стартовая карточка '+labels[start]+' исключена из выдачи. '+(dist[4]?'Минимальное число шагов до чайника — '+dist[4]+'. ':start===4?'Возврат к чайнику не добавляет товар. ':'До чайника пока нет пути. ')+
        'Возвратов к исходной карточке '+routes.filter(p=>p[p.length-1]===start).length+'.',
      view:graph+(rows.length?u.table(['Рекомендация','Шагов','Путей'],rows):u.code('Нет рекомендаций на этой глубине'))+
        u.code(routes.length?routes.slice(0,6).map(p=>p.join(' → ')).join('\n')+(routes.length>6?'\nЕщё путей '+(routes.length-6):''):'У карточки нет исходящих ссылок')
    };
  },
  tests:[[{},'Товаров 3 · путей 4 · из них к чайнику 2'],[{direct:true},'путей 6 · из них к чайнику 3'],[{start:'2'},'Товаров 2 · путей 2'],[{start:'2',back:false},'Товаров 1 · путей 1'],[{start:'4',back:false},'Товаров 0 · путей 0']]
};
  const questions = {
    q1: {"sec": "idea", "q": "Почему в сцене чайник встретился дважды?", "opts": [["В каталоге два чайника"], ["К нему ведут ссылки от фильтров и кувшина", 1], ["Он лежит в корзине дважды"]], "why": "Два пути к одной вершине дают две возможности перехода. В выдаче должен быть один товар."},
    q2: {"sec": "code", "q": "Зачем ограничивать глубину обхода?", "opts": [["Чтобы остановить обход при цикле", 1], ["Чтобы сравнивать цвета"], ["Чтобы исключить все ссылки к чайнику"]], "why": "Путь 1, 2, 4, 1 возвращается к началу. При сохранении глубины в строке цикл может каждый раз давать новую пару.", "code": "WHERE w.depth < ?", "lang": "sql"},
    q3: {"sec": "method", "q": "Что удобнее всего получить по ключу cart:17?", "opts": [["Список белых товаров"], ["Все корзины с чайником"], ["Содержимое одной корзины", 1]], "why": "По ключу записи извлекается её значение. Обратный поиск по товару потребует другой организации данных."},
    q4: {"sec": "method", "q": "Почему сходство названий Bigtable и колоночного хранения не предсказывает скорость запроса?", "opts": [["Любой файл содержит индекс по всем цветам"], ["Семейство организует свойства строки, у файла другое устройство", 1], ["Оба всегда читают все данные"]], "why": "Нужно отдельно изучить доступ по ключу строки в базе и чтение блоков столбцов в файле."},
    q5: {"sec": "method", "q": "Что обеспечивает локальная транзакция оплаты?", "opts": [["Автоматическую отмену внешнего списания"], ["Доставку сообщения ровно один раз"], ["Совместную фиксацию связанных изменений в базе", 1]], "why": "У внешней системы отдельная граница выполнения. Повтор уведомления требует проверки номера и суммы."}
  };
  window.PAGE = {
    id:"de-12-4", short:"DE-12", title:"Как выбрать хранилище под запрос", where:"модуль «Дата инженерия», тема 12 «Когда данные не помещаются в память», страница 12.4",
    aiData:"Присвоим воронке номер 1, фильтрам 2, кувшину 3, чайнику 4. Воронка, фильтры и чайник белые, кувшин синий. Первая проверка — найти все белые товары и получить номера 1, 2 и 4 независимо от устройства карточки.",
    scene: {parts, mount, info:"Выбор хранилища", hud:[{id:'ch',label:'Урок'},{id:'seq',label:'Шаг'}],
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Покупатель открывает карточку по номеру и ждёт, что вместе с заголовком появятся цвет и размер. Менеджер категории начинает с противоположной стороны. Он хочет найти все товары белого цвета. Для первого запроса достаточно найти одну запись. Второму понадобится способ найти одинаковое свойство у множества товаров."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "import json\nimport sqlite3\n\nitems = [(1, \"Воронка\", \"белый\"), (2, \"Фильтры\", \"белый\"),\n         (3, \"Кувшин\", \"синий\"), (4, \"Чайник\", \"белый\")]\nedges = [(1, 2), (1, 3), (2, 4), (3, 4), (4, 1)]\ndb = sqlite3.connect(\":memory:\")\ndb.executescript(\"\"\"\n    CREATE TABLE catalog(id INTEGER PRIMARY KEY, name TEXT, colour TEXT);\n    CREATE TABLE edge(src INT, dst INT, PRIMARY KEY(src, dst));\n\"\"\")\ndb.executemany(\"INSERT INTO catalog VALUES (?,?,?)\", items)\ndb.executemany(\"INSERT INTO edge VALUES (?,?)\", edges)\ndocuments = {k: json.dumps({\"name\": name, \"colour\": colour}, ensure_ascii=False)\n             for k, name, colour in items}\nwhite = [k for k in documents if json.loads(documents[k])[\"colour\"] == \"белый\"]\nrows = db.execute(\"SELECT id FROM catalog WHERE colour='белый' ORDER BY id\")\nassert white == [k for (k,) in rows] == [1, 2, 4]\nprint(\"Белый цвет\", white)\nfor limit in [1, 2, 3]:\n    found = db.execute(\"\"\"\n        WITH RECURSIVE walk(id, depth) AS (\n          SELECT 1, 0\n          UNION\n          SELECT e.dst, w.depth + 1 FROM walk w JOIN edge e ON e.src = w.id\n          WHERE w.depth < ?\n        )\n        SELECT id, min(depth) FROM walk WHERE id <> 1 GROUP BY id ORDER BY id\n    \"\"\", (limit,)).fetchall()\n    print(\"Глубина\", limit, found)\n    assert len(found) == (2 if limit == 1 else 3)\ndb.close()", "out": "Белый цвет [1, 2, 4]\nГлубина 1 [(2, 1), (3, 1)]\nГлубина 2 [(2, 1), (3, 1), (4, 2)]\nГлубина 3 [(2, 1), (3, 1), (4, 2)]"}}, glossary:{"word1": {"t": "Модель данных", "en": "Data model", "d": "Способ представления объектов, их свойств и связей."}, "word2": {"t": "Граф", "en": "Graph", "d": "Множество вершин и соединяющих их рёбер."}, "word3": {"t": "Рекурсивный запрос", "en": "Recursive query", "d": "Запрос, который использует строки предыдущего шага для получения следующих."}, "word4": {"t": "Семейство столбцов", "en": "Column family", "d": "Именованная группа столбцов, которую хранилище обрабатывает по общим правилам."}, "word5": {"t": "Транзакция", "en": "Transaction", "d": "Набор изменений, которые фиксируются или отменяются вместе."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["catalog.sql", "Временные таблицы PostgreSQL с JSONB, индексами и рекурсивным запросом к связям товаров."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-12-4-storage-models.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как выбрать хранилище под запрос». Задание — Добавьте прямую ссылку из карточки воронки в карточку чайника. Что изменится при ограничении в один и в два шага? Проверьте минимальное расстояние до чайника. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какой ответ нужен прямо сейчас». Сравни условия «Корзина» и «Платёж». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как выбрать хранилище под запрос» есть раздел «Почему платёж требует отдельного решения». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
