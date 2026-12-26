(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Требование", "Магазину нужна квитанция с номером и днём. Первая редакция имени указана в переменной.", "edition = v1", "Адрес local_file.receipt", "de-demo-v1.txt", "Магазин 17"], ["Пустая папка", "Состояние ещё не указывает на ресурс. План предлагает его добавить.", "Файла нет", "Сравнение с v1", "+ create", "1, 0, 0"], ["Применение", "В отдельной учебной папке создали только квитанцию. Её адрес появился в состоянии.", "Начальный план", "Создание файла", "shop=17", "1 ресурс"], ["Повторная проверка", "Содержимое и имя совпадают с конфигурацией. Вторая запись не нужна.", "Файл v1", "Проверка провайдера", "No changes", "0, 0, 0"], ["Новая редакция", "Передаём переменную v2. Изменится имя на диске, адрес в конфигурации останется прежним.", "de-demo-v1.txt", "edition = v2", "de-demo-v2.txt", "Путь изменён"], ["Предложение замены", "Провайдер пометил путь как требующий замены. План не применяем.", "Ресурс v1", "Сначала −, затем +", "Предложена v2", "1, 0, 1"], ["Ручная правка", "На диске осталась первая версия. Изменим её содержимое вне Terraform.", "shop=17", "Правка файла v1", "shop=18", "Есть расхождение"], ["Проверка пути", "План снова показывает создание по прежнему пути. Прежде чем продолжать, выясним причину ручной правки.", "Ожидается shop=17", "+ create", "Путь уже занят", "1, 0, 0"]];
  const experiment = ["Что предложит провайдер", "Смените редакцию или измените фактическое содержимое. Ищите ситуации, где одинаковые числа в плане требуют разных действий.", ["Действие", "Количество", "Причина"], [["Пустая папка", [["Создание", "1", "Нет объекта"], ["Изменение", "0", "—"], ["Удаление", "0", "—"]], "Создать v1", "Убедитесь, что ожидаемый путь свободен и объявлен один учебный файл."], ["Совпадение", [["Создание", "0", "v1 существует"], ["Изменение", "0", "Текст совпал"], ["Удаление", "0", "—"]], "Без изменений", "После создания команда сравнила свойства файла с описанием и различий не нашла."], ["Имя v2", [["Создание", "1", "Путь v2"], ["Изменение", "0", "—"], ["Удаление", "1", "Путь v1"]], "Замена", "Ноль в строке изменений на месте не отменяет удаления. Проверяйте оба пути."], ["Ручная правка", [["Создание", "1", "Вернуть v1"], ["Изменение", "0", "—"], ["Удаление", "0", "—"]], "Проверить содержимое", "Путь v1 занят файлом с другой записью. Восстановление ожидаемого текста может затереть ручную правку."]]];
  const parts = [{"n": "01", "name": "Описание", "s": [0, 1]}, {"n": "02", "name": "Создание", "s": [2, 3]}, {"n": "03", "name": "Замена", "s": [4, 5]}, {"n": "04", "name": "Расхождение", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, gold, red, ink, dim, navy, each, path, txt, badge, track}) => {
    const replace=k===4||k===5, drift=k>=6;
    return badge(200,29,241,k===1?'+ create':k===3?'No changes':k===5?'− / +':k===7?'+ create':'local_file.receipt',blue)+
      each(['Конфигурация','На диске'],(name,i)=>{
        const x=104+192*i, missing=i&&k<2, c=!i?blue:missing?dim:drift?red:replace?gold:mint;
        return track('M200 49V68H'+x+'V93',c,i*.14)+
          path('M'+(x-75)+' 93h116l34 34v96h-150Z',c,1.7,missing?'4 5':'',navy)+
          path('M'+(x+41)+' 93v34h34',c)+txt(x,145,missing?'Нет файла':!i&&replace?'v2.txt':'v1.txt',18,c)+
          txt(x,185,missing?'—':i&&drift?'shop=18':'shop=17',17,ink)+txt(x,246,name,16,c);
      });
  }, [6,7]);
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
  title:'Какие квитанции затронет план',
  hint:'Оставьте три файла на диске и два в описании. Выберите v2 и посчитайте удаления, включая обе замены.',
  controls:[
    ['old','Файлов на диске',1,0,5,1],
    ['want','Магазинов в описании',1,1,5,1],
    ['edition','Требуемая редакция','v1',[['v1','v1'],['v2','v2']]],
    ['edit','Изменён текст первой квитанции',false],
    ['state','Сохранены связи с объектами',true]
  ],
  render(v,u){
    let add=0, remove=0, occupied=0, detached=0;
    const table=[], marked=[], lines=[];
    for(let i=0;i<Math.max(v.old,v.want);i++){
      const exists=i<v.old, planned=i<v.want, modified=i===0&&exists&&v.edit;
      const tracked=exists&&v.state&&!modified;
      let action='Без изменений',symbol=' ';
      if(planned&&!tracked){
        action='Создать';add++;symbol='+';
        if(exists&&v.edition==='v1'){occupied++;action='Путь занят';marked.push(i)}
      }else if(planned&&v.edition==='v2'){
        action='Заменить';add++;remove++;symbol='−/+';marked.push(i);
      }else if(!planned&&tracked){
        action='Удалить';remove++;symbol='−';marked.push(i);
      }
      if(exists&&!tracked&&(!planned||v.edition==='v2')){detached++;if(!planned)action='Вне учёта'}
      const id=i+17;
      table.push([id,modified?'Правка':exists?'v1':'—',planned?v.edition:'—',action]);
      if(symbol!==' ')lines.push(symbol+' receipt['+id+']');
    }
    return {
      result:'Создать '+add+' · удалить '+remove+' · занятых путей '+occupied,
      why:(occupied?'До записи проверьте все занятые пути. ':'Замену считаем и созданием, и удалением. ')+(detached?'Старые файлы вне учёта — '+detached+'.':!v.state?'Состояние пусто. Установите, к какой среде оно относится.':'Предложенные действия ещё не применялись.'),
      view:u.table(['Магазин','Диск','Нужно','План'],table,marked)+u.code(lines.join('\n')||'No changes')+
        u.stats([['Создать',add,'teal'],['Изменить на месте',0],['Удалить',remove,remove?'red':'muted']]),
      tone:occupied?'bad':remove||detached?'warn':'ok'
    };
  },
  tests:[[{},'Создать 0 · удалить 0'],[{old:0},'Создать 1 · удалить 0'],[{old:3,want:2,edition:'v2'},'Создать 2 · удалить 3'],[{old:3,want:2,edit:true},'Создать 1 · удалить 1 · занятых путей 1'],[{old:3,want:2,state:false},'занятых путей 2']]
};
  const questions = {
    q1: {"sec": "idea", "q": "После смены edition план Terraform показывает создание и удаление по одному адресу ресурса. Как это прочитать?", "opts": [["Файл обновят на месте"], ["Старую квитанцию заменят новой", 1], ["Появятся две версии квитанции"]], "why": "По одному адресу запланированы удаление старого и создание нового объекта. Средняя цифра учитывает изменения на месте."},
    q2: {"sec": "code", "q": "Какое имя получит файл Terraform при edition = v2?", "opts": [["de-demo-v2.txt", 1], ["receipt.txt"], ["de-demo-v1.txt"]], "why": "Переменная edition подставляется в имя файла. В адресе ресурса может стоять receipt, но для имени в шаблоне задана основа de-demo-.", "code": "filename = \"${path.module}/de-demo-${var.edition}.txt\"", "lang": "python"},
    q3: {"sec": "method", "q": "Что означает код 2 у terraform plan с параметром -detailed-exitcode?", "opts": [["Ошибка форматирования"], ["План уже применён"], ["Обнаружены изменения", 1]], "why": "Код 2 означает, что план составлен и в нём есть изменения. При ошибке или отсутствии изменений код будет другим. Применяют план отдельной командой."},
    q4: {"sec": "method", "q": "Terraform планирует создать файл. Удалений в плане нет. Почему до применения всё же нужно проверить путь?", "opts": [["Там может быть другой файл с ценными данными", 1], ["План уже записал файл с новым содержимым"], ["Имена файлов нельзя менять через переменные"]], "why": "Операция создания на занятом пути может заменить содержимое. План пока только описывает действие."},
    q5: {"sec": "method", "q": "Какие файлы Terraform стоит защитить при передаче проекта из-за возможных секретных значений?", "opts": [["Только список версий провайдеров"], ["Состояние и сохранённый план", 1], ["Только перечень имён ресурсов"]], "why": "Состояние и двоичный план могут содержать значения свойств и секреты. Проверяйте доступ и место хранения."}
  };
  window.PAGE = {
    id:"de-14-3", short:"DE-14", title:"Описание инфраструктуры в Terraform", where:"модуль «Дата инженерия», тема 14 «Облачная инфраструктура и стоимость», страница 14.3",
    aiData:"Откройте `main.tf`. В начале указаны допустимые версии Terraform и точная версия провайдера `hashicorp/local`. В блоке `variable` переменная `edition` по умолчанию равна `v1`. Допустимы только `v1` и `v2`. В нашем задании это две редакции имени квитанции.",
    scene: {parts, mount, info:"План Terraform",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Магазин собирает отдельную среду для проверки отчёта за 8 марта. В ней должна лежать квитанция с номером магазина и датой. Авторы договорились хранить описание среды вместе с проектом, чтобы коллега мог повторить настройку в новой папке."},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "def plan(saved, actual, desired):\n    if saved is None:\n        return \"создать\", (1, 0, 0)\n    if actual != saved:\n        return \"восстановить\", (1, 0, 0)\n    if saved != desired:\n        return \"заменить\", (1, 0, 1)\n    return \"оставить\", (0, 0, 0)\n\n\nfirst = (\"de-demo-v1.txt\", \"shop=17\")\nsecond = (\"de-demo-v2.txt\", \"shop=17\")\nfor args in [(None, None, first), (first, first, first), (first, first, second),\n             (first, (first[0], \"shop=18\"), first)]:\n    print(*plan(*args))\nassert plan(first, first, second)[1] == (1, 0, 1)\nassert plan(first, None, first)[1] == (1, 0, 0)", "out": "создать (1, 0, 0)\nоставить (0, 0, 0)\nзаменить (1, 0, 1)\nвосстановить (1, 0, 0)"}}, glossary:{"word1": {"t": "Инфраструктура как код", "en": "Infrastructure as code", "d": "Описание требуемой среды в файлах, которые можно версионировать и проверять."}, "word2": {"t": "Провайдер", "en": "Provider", "d": "Компонент Terraform для взаимодействия с конкретными типами ресурсов."}, "word3": {"t": "Состояние Terraform", "en": "Terraform state", "d": "Сведения о связи описанных ресурсов с реальными объектами."}, "word4": {"t": "Дрейф", "en": "Drift", "d": "Изменение фактической среды вне согласованного описания."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["main.tf", "Конфигурация одного учебного файла и проверка значения переменной edition."], ["check.ps1", "Проверка форматирования, инициализации, конфигурации и плана в PowerShell без применения."], ["plans.txt", "Четыре текстовых плана Terraform 1.13.5 с провайдером hashicorp/local 2.5.3."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-14-3-terraform-plan.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Описание инфраструктуры в Terraform». Задание — Предположите, что коллега взял только `main.tf` и в новой пустой папке сразу построил план с `edition=v2` после инициализации. Появится ли в нём удаление v1? Объясните отличие от третьего плана в архиве. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что предложит провайдер». Сравни условия «Пустая папка» и «Ручная правка». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Описание инфраструктуры в Terraform» есть раздел «Что хранить отдельно от проекта». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
