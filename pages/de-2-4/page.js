(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Договорились о версии", "Обе машины получают образ с PostgreSQL 16. Тег задаёт основную версию.", "compose.yaml", "Сервис db", "postgres:16", "Версия 16"], ["Выделили место", "При первом запуске именованный том пуст. В него попадут файлы базы.", "shop_data", "Подключить том", "Каталог данных", "Пусто"], ["С компьютера", "Клиенту на компьютере нужен опубликованный порт. Внутри сервер слушает другой.", "127.0.0.1", "55432 → 5432", "db", "Маршрут А"], ["Соседний сервис", "В общей сети обращаемся к имени сервиса и порту PostgreSQL.", "Загрузчик", "db:5432", "Тот же сервер", "Маршрут Б"], ["Первый старт", "Образ создаёт базу и исполняет SQL. Процесс уже виден, но проверка сети может ещё не проходить.", "Пустой том", "shop.sql", "6 таблиц", "Подготовка"], ["Сервер отвечает", "Успешный результат означает готовность принять подключение. Запрос к данным ещё впереди.", "pg_isready", "Код 0", "Соединения доступны", "Есть ответ"], ["Читаем", "Считаем отдельно заказы и историю статусов. На один номер бывает несколько событий.", "shop", "Два count(*)", "231 и 483", "Есть данные"], ["Новый запуск", "Сервер видит заполненный каталог и открывает прежние таблицы. Повторного импорта нет.", "Прежний том", "Запуск db", "231 заказ", "Без удвоения"]];
  const experiment = ["Какой адрес выбрать", "Сервер уже отвечает и пароль верен. Сравните подключения к одной службе из разных мест.", ["Настройка", "Значение"], [["С компьютера", [["Клиент", "Компьютер"], ["Адрес", "127.0.0.1"], ["Порт", "55432"], ["Назначение", "db"]], "231 заказ", "Сработало опубликованное соответствие портов."], ["Из загрузчика", [["Клиент", "Сервис загрузки"], ["Адрес", "db"], ["Порт", "5432"], ["Назначение", "db"]], "231 заказ", "В той же сети работает имя сервиса и внутренний порт."], ["Петля", [["Клиент", "Сервис загрузки"], ["Адрес", "localhost"], ["Порт", "55432"], ["Назначение", "Сам загрузчик"]], "Нет соединения", "В учебном загрузчике нет PostgreSQL. Запрос до db не дошёл."], ["Перезапуск", [["Клиент", "Компьютер"], ["Адрес", "127.0.0.1"], ["Порт", "55432"], ["Назначение", "db с прежним томом"]], "231 заказ", "После повторного старта файл загрузки не исполняется снова."]]];
  const parts = [{"n": "01", "name": "Образ", "s": [0, 1]}, {"n": "02", "name": "Сеть", "s": [2, 3]}, {"n": "03", "name": "Запуск", "s": [4, 5]}, {"n": "04", "name": "Данные", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, violet, gold, dim, path, box, txt, badge, appear, track, mark, stack}) => {
    const host=k===2, job=k===3;
    return box(129,13,256,163,violet,violet+'0d',16,'5 5')+txt(258,35,'Сеть Compose',16,violet)+
      badge(66,127,106,'127.0.0.1',host?mint:dim)+txt(64,91,'55432',16,blue)+
      badge(204,82,119,'Загрузчик',job?mint:dim)+
      (host?track('M119 127H279'):path('M119 127H279'))+
      (job?track('M264 82H328V106'):path('M264 82H328V106'))+
      badge(324,127,102,'db:5432',blue)+
      (k?track('M324 147V204',gold,.22)+stack(324,231,89,3,gold)+txt(250,222,'shop_data',18,gold,150,'end'):'')+
      (k>=4?appear(txt(26,194,k===4?'shop.sql':k===5?'pg_isready':'231 заказ',18,mint,200,'start')+mark(57,225),.3):'');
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
const workshop={
 title:"Проложите путь к PostgreSQL",
 hint:"Соберите два работающих подключения. Укажите, откуда идёт запрос, адрес сервера и порт. Затем проверьте, какой клиент заметит смену публикации.",
 controls:[
  ["from","Клиент","host",[["host","На компьютере"],["net","Соседний сервис"]]],
  ["addr","Адрес","local",[["local","127.0.0.1"],["db","db"]]],
  ["port","Порт клиента","55432",[["5432","5432"],["55432","55432"],["55433","55433"]]],
  ["moved","Опубликовать на 55433",false],
  ["up","Сервер готов принимать соединения",true]
 ],
 render(v,u){
  const host=v.from==="host",published=v.moved?"55433":"55432",target=host?published:"5432",addr=v.addr==="local"?"127.0.0.1":"db";
  const nameOK=host?v.addr==="local":v.addr==="db",portOK=target===v.port,ok=nameOK&&portOK&&v.up;
  const dest=host?"127.0.0.1:"+published:"db:5432";
  const stage=!nameOK?(host?"Имя неизвестно":"Запрос к себе"):!portOK?"Другой порт":!v.up?"Сервис недоступен":"231 заказ";
  const sign=(flag)=>flag?"teal":"red";
  const path=[["Клиент",host?"Компьютер":"Загрузчик","blue"],["Адрес",addr+":"+v.port,sign(nameOK&&portOK)]];
  if(host)path.push(["Публикация",published+" → 5432",!nameOK?"muted":sign(portOK)]);
  path.push(["PostgreSQL",ok?"shop":v.up?"Порт 5432":"Остановлен",ok?"teal":"muted"]);
  return {view:u.flow(path)+u.code("psql -h "+addr+" -p "+v.port+" -U student -d shop"),result:stage+" · нужен "+dest,
  why:!nameOK?(host?"Имя db в нашем опыте известно только внутри сети Compose.":"Локальный адрес принадлежит загрузчику. Через него сервер магазина недоступен."):!portOK?(host?"По этому порту нет маршрута в учебный контейнер. На 5432 может ответить другой сервер.":"В общей сети PostgreSQL принимает запросы на 5432."):!v.up?"Адрес и порт верны. Дождитесь готовности сервиса.":"Путь собран. В учебной модели таблицы уже загружены и доступ к ним выдан.",tone:ok?"ok":"warn"};
 },
 tests:[[{},"231 заказ"],[{moved:true},"Другой порт"],[{from:"net"},"Запрос к себе"],[{from:"net",addr:"db",port:"5432",moved:true},"231 заказ"],[{up:false},"Сервис недоступен"]]
};
  const questions = {
    q1: {"sec": "idea", "q": "При первом запуске контейнера PostgreSQL загрузил 231 заказ. Почему при перезапуске с тем же томом число заказов не удвоилось?", "opts": [["Сервер открыл уже заполненный каталог", 1], ["Скрипт загрузки удалил старые заказы"], ["База объединила дубли по номеру"]], "why": "В этом образе скрипты начальной загрузки выполняются при пустом каталоге данных. Сервер нашёл в томе готовую базу и повторно их не запускал."},
    q2: {"sec": "method", "q": "Сервис db публикует порт по правилу 127.0.0.1:55432:5432. Какой адрес базы указать в соседнем сервисе той же сети Compose?", "opts": [["localhost:55432"], ["db:5432", 1], ["db:55432"]], "why": "Имя сервиса и внутренний порт работают без выхода на компьютер."},
    q3: {"sec": "code", "q": "Что доказывает код 0 этой команды?", "opts": [["В базе 231 заказ"], ["У роли есть доступ к orders"], ["Сервер принимает соединения", 1]], "why": "Утилита проверяет готовность сервера. Данные и права проверяются отдельным запросом.", "code": "pg_isready -h 127.0.0.1 -U student -d shop", "lang": "python"},
    q4: {"sec": "method", "q": "В правиле 127.0.0.1:55432:5432 внешний порт изменили на 55433. Какому клиенту нужно сменить порт?", "opts": [["Клиенту на компьютере", 1], ["Соседнему сервису Compose"], ["Обоим клиентам"]], "why": "Изменился опубликованный порт, PostgreSQL по-прежнему слушает 5432."},
    q5: {"sec": "method", "q": "В PostgreSQL подтвердили изменение статуса по ошибке. Каким будет статус после перезапуска с тем же томом?", "opts": [["Вернётся значение из файла загрузки"], ["Останется ошибочное значение", 1], ["Ошибка исчезнет вместе со строкой заказа"]], "why": "Сохранность файлов сама по себе не восстанавливает прежнюю версию строки."}
  };
  window.PAGE = {
    id:"de-2-4", short:"DE-02", title:"PostgreSQL в контейнере", where:"модуль «Дата инженерия», тема 02 «Рабочая среда инженера», страница 2.4",
    aiData:"Представьте, что у вас уже есть PostgreSQL на стандартном порту 5432. Чтобы ему не мешать, опубликуем учебный порт только на локальном адресе компьютера. В файле Compose указан маршрут `127.0.0.1:55432:5432`. С компьютера клиент обращается к `127.0.0.1` на порт 55432. Docker направляет соединение внутрь контейнера на 5432.",
    scene: {parts, mount, info:"PostgreSQL в контейнере",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"В файле настроек Compose вы указываете, какую версию PostgreSQL запустить и где хранить данные. Docker загружает образ с программой и её окружением, а затем на его основе создаёт контейнер. Внутри него и работает сервер PostgreSQL."},
    widgets:{lab,sandbox}, questions, code:{"sample1": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT current_database(), current_user;\nSELECT count(*) FROM orders;\nSELECT count(*) FROM order_status_log;"}, "sample2": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT current_database(), current_user,\n       inet_server_addr(), inet_server_port();"}, "sample3": {"title": "Запрос SQL", "lang": "sql", "code": "SELECT table_schema, table_name\nFROM information_schema.tables\nWHERE table_name IN ('orders', 'order_status_log')\nORDER BY table_schema, table_name;"}, "sample4": {"title": "Запрос SQL", "lang": "sql", "code": "CREATE TABLE public.restart_note (label text PRIMARY KEY);\nINSERT INTO public.restart_note VALUES ('before-stop');\nSELECT label FROM public.restart_note;"}, "sample5": {"title": "Команды терминала", "lang": "text", "code": "python make_password.py\ndocker compose config --quiet\ndocker compose up -d --wait\ndocker compose ps\ndocker compose exec -T db pg_isready -h 127.0.0.1 -U student -d shop\ndocker compose exec -T db psql -U student -d shop -f /checks/check.sql"}, "example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from pathlib import Path\nimport sqlite3\n\nfolder = Path(__file__).resolve().parent\ndb = sqlite3.connect(\":memory:\")\ndb.executescript((folder / \"shop.sql\").read_text(encoding=\"utf8\"))\nquery = (folder / \"check.sql\").read_text(encoding=\"utf8\")\norders, events = db.execute(query).fetchone()\nprint(\"Заказов\", orders, \"событий\", events)\nassert (orders, events) == (231, 483)\ndb.close()", "out": "Заказов 231 событий 483"}}, glossary:{"word1": {"t": "Образ", "en": "image", "d": "Набор файлов и настроек, на основе которого создают контейнер."}, "word2": {"t": "Контейнер", "en": "container", "d": "Изолированная среда выполнения процесса с собственной файловой системой и сетевыми настройками."}, "word3": {"t": "Том", "en": "volume", "d": "Хранилище данных Docker с жизненным циклом, независимым от отдельного контейнера."}, "word4": {"t": "Порт", "en": "port", "d": "Числовой адрес службы на выбранном сетевом узле."}, "word5": {"t": "Проверка готовности", "en": "healthcheck", "d": "Команда, результат которой помогает определить, можно ли обращаться к сервису."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["shop.sql", "Схема и данные для пустой базы"], ["check.sql", "Контроль числа заказов и событий"], ["make_password.py", "Однократное создание пароля в локальном файле"], ["compose.yaml", "PostgreSQL 16 с томом и проверкой готовности"], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-2-4-postgres-compose.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «PostgreSQL в контейнере». Задание — Измените опубликованный порт на свободный, например 55433, и снова выполните `docker compose up -d --wait`. Какие адреса понадобятся клиентам? Сколько записей должно остаться при сохранении прежнего тома? Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Какой адрес выбрать». Сравни условия «С компьютера» и «Перезапуск». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «PostgreSQL в контейнере» есть раздел «Почему том не заменяет копию». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
