(function () {
  'use strict';
  const page = {"id":"bi-12-2","short":"BI 12.2","title":"Как собрать и проверить экран","where":"модуль BI, глава 12 «Итоговый проект. Утро управляющего», урок 12.2","aiData":"Продажи сети за 24 мая на две тысячи рублей ниже, чем за 17 мая. Выберите «Парк», проверьте три заказа и вернитесь к общему итогу. Справится ли с этим коллега без подсказки? Учебные файлы — base.csv, expected.csv, acceptance.csv.","code":{"demo":{"title":"Какие номера подтверждают карточку","badge":"Python 3.11","lang":"python","code":"import csv\n\ndef load(file):\n    with open(file, encoding='utf-8') as f:\n        return list(csv.DictReader(f))\n\nrows = load('base.csv')\nfor store in ['Сеть', 'Парк', 'Река', 'Сад']:\n    group = [r for r in rows if r['created'] == '24'\n             and (store == 'Сеть' or r['store'] == store)]\n    paid = [r for r in group if r['status'] == 'paid']\n    ids = [r['id'] for r in paid]\n    print(store, ids, len(paid), 'из', len(group),\n          'на', sum(int(r['rub']) for r in paid), 'руб.')","out":"Сеть ['241', '242', '244', '245', '246'] 5 из 7 на 10000 руб.\nПарк ['241', '242'] 2 из 3 на 3000 руб.\nРека ['244', '245'] 2 из 2 на 3500 руб.\nСад ['246'] 1 из 2 на 3500 руб."}},"glossary":{"t1":{"t":"Вклад филиала","en":"contribution to change","d":"Разность сумм этого филиала за два периода, которую можно сложить с такими же разностями других филиалов."},"t2":{"t":"Область фильтра","en":"filter scope","d":"Часть отчёта, на расчёты которой распространяется выбор пользователя."},"t3":{"t":"Сценарий проверки","en":"test scenario","d":"Последовательность действий и ожидаемых результатов, с которыми сверяют работу отчёта."}},"materials":[["base.csv","Заказы по состоянию на 25 мая, 07:30"],["expected.csv","Независимый контроль числа заказов по дню создания"],["acceptance.csv","Бланк наблюдений за проверкой экрана"],["practice.md","Самостоятельная работа и состав файлов"],["example.py","Проверка из урока"],["solution.py","Решение с пояснениями"],["bi-12-2-morning-report.md","Урок в формате Markdown"]],"prompts":[["Задания для коллеги","Оцени, не подсказывают ли мои вопросы, куда нажать. Перепиши их как просьбы управляющего."],["Несовпадение","Придумай одно расхождение между списком и карточкой. Дай мне найти его через контрольные числа."]]};
  const figures = [["table","Сверка двух воскресений",[["Филиал","17 мая","24 мая","Вклад"],["Парк",5000,3000,-2000],["Река",4000,3500,-500],["Сад",3000,3500,500]],"Все суммы в рублях"],["pair","Сеть целиком",[["Продажи",12000,10000]],"Рубли · оплаченные без отмен",{"names":["17 мая","24 мая"]}],["bars","Вклад в изменение по сети",[["Парк",-2000],["Река",-500],["Сад",500]],"24 мая минус 17 мая · рубли",{"unit":" ₽"}],["cards","Вся сеть · 24 мая",[["Сумма","10 000 ₽"],["Изменение","−2 000 ₽"],["Оплачено","5 из 7"],["Доля","71,4%"]],"Сравнение с 17 мая"],["cards","Парк · 24 мая",[["Сумма","3 000 ₽"],["Изменение","−2 000 ₽"],["Оплачено","2 из 3"],["Доля","66,7%"]],"Сравнение с 17 мая"],["table","Парк · заказы 24 мая",[["№","Статус","Сумма","Вклад"],["241","Оплачен",2000,2000],["242","Оплачен",1000,1000],["243","Отменён",3000,0]],"Рубли · номер сохранён"],["cards","Сеть · 24 мая",[["Оплачено",5],["Знаменатель",7],["Доля","71,4%"],["В выборке",7]],"Знаменатель — заказы в выборке"],["flow","Задание без подсказок",[["Вся сеть","Назвать продажи 24 мая"],["Парк","Определить долю оплат"],["Заказы","Найти отмену"],["Возврат","Проверить итог сети"]],"Запишите ответы и порядок действий"],["bars","Вклад в изменение по сети",[["Сад",500],["Река",-500],["Парк",-2000]],"24 мая минус 17 мая · рубли",{"unit":" ₽"}],["table","Сверка двух воскресений",[["Филиал","17 мая","24 мая","Вклад"],["Сад",3000,3500,500],["Река",4000,3500,-500],["Парк",5000,3000,-2000]],"Все суммы в рублях"],["cards","Парк · 24 мая",[["Оплачено",2],["Знаменатель",3],["Доля","66,7%"],["В выборке",3]],"Знаменатель — заказы в выборке"],["cards","Парк · 24 мая",[["Оплачено",2],["Знаменатель",7],["Доля","28,6%"],["В выборке",3]],"Знаменатель — вся сеть"],["cards","Река · 24 мая",[["Оплачено",2],["Знаменатель",2],["Доля","100,0%"],["В выборке",2]],"Знаменатель — заказы в выборке"],["cards","Река · 24 мая",[["Оплачено",2],["Знаменатель",7],["Доля","28,6%"],["В выборке",2]],"Знаменатель — вся сеть"],["cards","Сад · 24 мая",[["Оплачено",1],["Знаменатель",2],["Доля","50,0%"],["В выборке",2]],"Знаменатель — заказы в выборке"],["cards","Сад · 24 мая",[["Оплачено",1],["Знаменатель",7],["Доля","14,3%"],["В выборке",2]],"Знаменатель — вся сеть"],["cards","Сеть · 24 мая",[["Оплачено",5],["Знаменатель",7],["Доля","71,4%"],["В выборке",7]],"Знаменатель — вся сеть"]];
  const frames = [0,1,2,3,4,5,6,7].map(i=>figures[i]);
  const experiences = {"lab":{"title":"Что положить перед управляющим","hint":"Подберите вид для быстрого поиска потери и для сверки исходных сумм.","axes":[["Порядок",["Сначала снижение","Сначала рост"]],["Вид",["Полосы","Таблица"]]],"states":[[2,"Сеть · −2 000 ₽","Сначала видим оба снижения. Найдите две одинаковые по длине полосы разного знака."],[0,"Сеть · −2 000 ₽","Сначала видим оба снижения. В таблице видна и база каждого изменения."],[8,"Сеть · −2 000 ₽","Если начать с роста, до крупнейшей потери придётся дойти в конце. Найдите две одинаковые по длине полосы разного знака."],[9,"Сеть · −2 000 ₽","Если начать с роста, до крупнейшей потери придётся дойти в конце. В таблице видна и база каждого изменения."]],"extra":{}},"test":{"title":"Какие заказы остались в знаменателе","hint":"Закрепите знаменатель на уровне сети, затем верните его к выборке. Найдите случай, когда разницы не видно.","axes":[["Выбрано",["Парк","Река","Сад","Сеть"]],["Знаменатель",["Как в выборке","Вся сеть"]]],"states":[[10,"2 из 3 · 66,7%","В знаменателе все заказы филиала «Парк», включая те, что не вошли в сумму."],[11,"2 из 7 · 28,6%","Получилась часть всех заказов сети. Верните фильтр в знаменатель для расчёта внутри филиала."],[12,"2 из 2 · 100,0%","В знаменателе все заказы филиала «Река», включая те, что не вошли в сумму."],[13,"2 из 7 · 28,6%","Получилась часть всех заказов сети. Верните фильтр в знаменатель для расчёта внутри филиала."],[14,"1 из 2 · 50,0%","В знаменателе все заказы филиала «Сад», включая те, что не вошли в сумму."],[15,"1 из 7 · 14,3%","Получилась часть всех заказов сети. Верните фильтр в знаменатель для расчёта внутри филиала."],[6,"5 из 7 · 71,4%","Вся сеть выбрана целиком. Оба способа совпадают, поэтому ошибку легче найти на одном магазине."],[16,"5 из 7 · 71,4%","Вся сеть выбрана целиком. Оба способа совпадают, поэтому ошибку легче найти на одном магазине."]],"extra":{}}};
  const questions = {
    q1: {"sec":"method","q":"Продажи «Реки» снизились на 500 ₽, а «Сада» выросли на 500 ₽. Как изменились их суммарные продажи?","opts":[["1 000 ₽"],["0 ₽",1],["−500 ₽"]],"why":"Пятьсот рублей роста погасили пятьсот рублей снижения."},
    q2: {"sec":"check","q":"У «Реки» и «Сада» изменения продаж взаимно погасились. Какая величина останется прежней при переходе от сети к «Парку»?","opts":[["Выручка за 24 мая"],["Число оформленных заказов"],["Изменение выручки в рублях",1]],"why":"Потеря «Парка» совпала с потерей сети. Выбранный магазин нужно указывать рядом с итогом."},
    q3: {"sec":"check","q":"У «Парка» два оплаченных заказа и один отменённый. По сети всего семь заказов и пять оплат. Какова доля оплат среди заказов «Парка»?","opts":[["Две трети",1],["Две седьмых"],["Две пятых"]],"why":"Знаменатель должен включать три покупки филиала, в том числе отменённую."},
    q4: {"sec":"check","q":"В «Саду» № 246 оплачен, № 247 ожидает оплаты. Какого заказа не будет в списке ids, если paid содержит только действующие оплаты?","opts":[["№ 246"],["№ 247",1],["Обоих заказов"]],"why":"В список попадают только действующие оплаты. № 247 пока ожидает платежа.","lang":"python","code":"ids = [r['id'] for r in paid]"},
    q5: {"sec":"check","q":"Сначала коллега проверил долю оплат в «Парке», затем вернулся к сети. Что важно проверить в карточке доли?","opts":[["Время последнего расчёта отчёта"],["Порядок магазинов в таблице"],["И числитель, и знаменатель",1]],"why":"Вместо двух оплат из трёх заказов должны появиться пять из семи. Если отбор сняли только в одной части дроби, доля будет неверной."}
  };
  const widgets = {};
  Object.entries(experiences).forEach(([name,data]) => {
    data.states = data.states.map(([index,a,b]) => [figures[index],a,b]);
    widgets[name] = (box,api) => BICharts.mount(box,api,data,page.id+'-'+name);
  });
  const scene = {
    info: "Конструктор утреннего отчёта",
    aiNote: page.aiData,
    steps: [{"title":"Пока только числа","body":"<p>Три магазина, два воскресенья и&nbsp;три изменения. Найдите самый большой минус в&nbsp;правой колонке.<\/p>","dur":3800},{"title":"Свернём до сети","body":"<p>Получаем одну пару сумм. По&nbsp;ней можно сказать, сколько сеть потеряла, но&nbsp;ещё не&nbsp;видно, куда звонить.<\/p>","dur":3800},{"title":"Вернём магазины","body":"<p>Две полосы уходят влево, одна вправо. «Парк» даёт самое большое снижение.<\/p>","dur":3800},{"title":"Всё ещё минус две тысячи","body":"<p>В&nbsp;общей сумме два соседних изменения погасили друг друга. Проверим, что меняется при&nbsp;выборе «Парка».<\/p>","dur":3800},{"title":"Выбрали «Парк»","body":"<p>Сумма уменьшилась, число заказов тоже. Заголовок и&nbsp;доля указывают на&nbsp;выбранный филиал, хотя изменение совпало.<\/p>","dur":3800},{"title":"Откроем список","body":"<p>№&nbsp;243 отменён. Он нужен для&nbsp;проверки знаменателя. В&nbsp;столбце вклада в&nbsp;продажи у&nbsp;него ноль.<\/p>","dur":3800},{"title":"Вернём весь набор","body":"<p>Снова считаем по&nbsp;сети. Оба числа должны вернуться к&nbsp;исходным значениям.<\/p>","dur":3800},{"title":"Проверим на коллеге","body":"<p>Дайте сохранённую копию коллеге, который не&nbsp;видел, как вы собирали отчёт. Сверьте его ответы со&nbsp;своими и&nbsp;запишите, где он впервые замешкался.<\/p>","dur":3800}],
    parts: [{"n":"01","name":"Итоги","s":[0,1]},{"n":"02","name":"Сравнение","s":[2,3]},{"n":"03","name":"Выбор","s":[4,5]},{"n":"04","name":"Возврат","s":[6,7]}],
    mount(root,api) { return BICharts.mountScene(root,api,frames,page.id); }
  };
widgets.project = function(box) {
    function report(box, data, mode, editable, start, css) {
      const stores=['Парк','Река','Сад'], times=['07:30','07:40','07:50'];
      const fmt=n=>n.toLocaleString('ru-RU').replace(/\s/g,' ')+' ₽';
      const signed=n=>n<0?'−'+fmt(-n):(n>0?'+':'')+fmt(n);
      const html=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
      const statuses={paid:'Оплачен',open:'Ждёт оплаты',void:'Отменён'};
      let state={...start}, current=0, selected=-1, drill=false, narrow=false,baseDay=false,notice='';
      const b=(op,text,on=false,other='')=>`<button type="button" data-do="${op}" ${other} aria-pressed="${on}">${text}</button>`;
      const group=(title,k,values)=>`<div class="pj-line" role="group" aria-label="${title}"><strong>${title}</strong><div>${values.map((v,i)=>b(k+'-'+i,v,state[k]===i)).join('')}</div></div>`;
      function download(body,name,type){
        const url=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'})), el=document.createElement('a');
        el.href=url;el.download=name;box.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
      }
      function draw(focus=''){
        const rows=data[current], snapshot=state.snap||times[current],draft=mode===1,final=mode===3;
        const expected={3:3,10:3,17:5,24:7};
        const ready=Object.entries(expected).every(([day,n])=>rows.filter(r=>r[1]===+day).length===n)&&rows.length===18&&new Set(rows.map(r=>r[0])).size===18&&data[0].every(r=>rows.some(item=>r[0]===item[0]));
        const matches=(day,ix=-1)=>rows.filter(r=>r[1+state.date]===day&&(ix<0||r[3]===stores[ix]));
        const accepted=r=>r[5]==='paid'||(state.gross&&r[5]==='void');
        const sum=r=>r.reduce((n,x)=>n+(accepted(x)?x[4]:0),0);
        const info=(day,ix)=>{const a=matches(day,ix);return {total:sum(a),count:a.length,ok:a.filter(accepted).length,rows:a}};
        const day=state.compare?10:17, today=info(24,selected),before=info(day,selected);
        const pct=r=>r.count?(100*r.ok/r.count).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%':'—';
        const segment=selected===-1?'Вся сеть':stores[selected],shown=baseDay?before:today;
        const changes=stores.map((s,i)=>info(24,i).total-info(day,i).total);
        const scale=Math.max(1,...changes.map((v,i)=>info(24,i).count?Math.abs(v):0));
        const metric=state.gross?'Все прошедшие оплаты':'Действующие оплаты';
        const basis=state.date?'первой оплаты':'создания';
        const description=`${metric} по дню ${basis}. Сравнение 24 и ${day} мая. Срез на 25 мая, ${snapshot} по Минску.`;
        const brief=`Утро управляющего · ${description}\nОдин номер — один заказ. Суммы в рублях. ${state.gross?'Полные отмены остаются в сумме.':'Отменённые и неоплаченные заказы исключены из суммы.'}\nЕсли по дню не хватает заказов, ${state.allow?'публикуем промежуточную сумму (требуется пересмотреть правило)':'сохраняем предыдущий проверенный отчёт с его временем'}.\nСеть за 24 мая — ${fmt(info(24,-1).total)}, за ${day} мая — ${fmt(info(day,-1).total)}.\n${stores.map((s,i)=>s+' '+signed(changes[i])).join(' · ')}`;
        const short=`${description} ${segment}. ${fmt(today.total)}, изменение ${signed(today.total-before.total)}. ${today.ok} из ${today.count}.`;
        const heading=draft?'Условия задачи':final?'Проверка поставки':'Утро управляющего';
        const draftControls=group('Дата','date',['Создание','Первая оплата'])+group('Заказы','gross',['Действующие оплаты','Включая отмены'])+group('Сравнить с','compare',['17 мая','10 мая'])+group('При недостаче','allow',['Сохранить прежний срез','Обновить итог']);
        const settings=group('Сравнение','chart',['Полосы','Таблица'])+group('Доля оплат','show',['Показать','Скрыть'])+group('Порядок','order',['Сначала снижение','Сначала рост']);
        const phase=`<div class="pj-nav">${b('original','Исходная · 07:30',!current)}${b('partial','Открыть поставку · 07:40',current===1)}${b('fixed','Исправление · 07:50',current===2,current===0?'disabled':'')}</div>`;
        const editor=!editable?'':`<div class="pj-edit">${draft?draftControls:final?phase:settings}${!draft?b('width',narrow?'Обычная ширина':'Как на телефоне',narrow):''}</div>`;
        const contrib=stores.map((s,i)=>[s,i,changes[i]]).sort((a,b)=>state.order?b[2]-a[2]:a[2]-b[2]);
        const chart=contrib.map(([name,i,v])=>{
          const p=Math.abs(v/scale)*50;
          if(!ready&&!info(24,i).count)return b('select-'+i,'<span>'+name+'</span><span></span><strong>Нет строк</strong>',selected===i,'class="pj-filter"');
          const bar=`<span class="pj-bar"><i style="left:${v<0?50-p:50}%;width:${p}%;background:${v<0?'#ffb879':'#61e1c4'}"></i></span>`;
          const table=`<span class="pj-tiny">${fmt(info(day,i).total)} → ${fmt(info(24,i).total)}</span>`;
          return b('select-'+i,`<span>${name}</span>${state.chart?table:bar}<strong>${signed(v)}</strong>`,selected===i,'class="pj-filter"');
        }).join('');
        const scope=`<div class="pj-headline"><span>${segment} · 24 мая</span>${selected!==-1?b('all','К итогу сети'):''}</div>`;
        const line=(a,v)=>`<div class="pj-stat"><small>${a}</small><strong>${v}</strong></div>`;
        const numbers=!today.count?line('24 мая','Нет данных')+line('За '+day+' мая',fmt(before.total)):line('Сумма за 24 мая',fmt(today.total))+line('К '+day+' мая',signed(today.total-before.total))+line('За '+day+' мая',fmt(before.total))+(draft||state.show?'':line('Оплачено за 24 мая',pct(today)+' · '+today.ok+' из '+today.count));
        const delta=`<strong>Вклад филиалов · вся сеть</strong><small>24 мая минус ${day} мая${draft?'':' · выберите филиал для проверки'}</small><div class="pj-bars${state.chart?' pj-table':''}">${chart}</div>`;
        const detail=`<div class="pj-nav">${b('orders',drill?'Свернуть заказы':'Показать заказы',drill)}${drill?b('now','24 мая',!baseDay)+b('last',day+' мая',baseDay):''}</div>`;
        const listings=drill?`<strong>${segment} · ${baseDay?day:24} мая · ${shown.count?fmt(shown.total):"Нет строк"}</strong>${shown.rows.map(r=>`<div class="pj-item"><span>№ ${r[0]} · ${r[3]}<small>${statuses[r[5]]} · ${fmt(r[4])}</small></span><b>${accepted(r)?fmt(r[4]):'Вклад 0 ₽'}</b></div>`).join('')}`:'';
        const defect=`<p class="pj-warning">${draft&&state.allow?'При неполной поставке такой выбор даст ложную просадку. Обсудите его перед выпуском.':!ready?'Предварительные данные. Получено '+rows.filter(r=>r[1]===24).length+' из 7 заказов за 24 мая. Не публикуйте эту сумму. Последний полный срез — 07:30.':'Все 18 заказов на месте, номера уникальны.'}</p>`;
        box.className=box.className.includes('pj-root')?box.className:box.className+' pj-root';
        box.innerHTML=`<div class="pj-cover"><strong>${heading}</strong>${editable?b('reset','Сбросить'):''}</div>${editor}<div class="pj-preview" style="max-width:${narrow?'340px':'100%'}"><div class="pj-canvas"><div class="pj-note">${description}</div>${!ready||draft&&state.allow?defect:''}${scope}<div class="pj-stats">${numbers}</div>${delta}${draft?'':detail+listings}${ready&&!draft?defect:''}${draft?'':`<small>В доле оплат учитываем все заказы выбранного филиала за день создания. В числителе — оплаченные без отмен. Вклад филиалов всегда показан для сети.</small>`}${!editable&&state.note?`<p class="pj-memo">${html(state.note)}</p>`:''}</div></div>${editable?`<div class="pj-send"><label>${draft?'Какой филиал проверите первым и почему?':'Записка управляющему'}<textarea rows="3" maxlength="1600" placeholder="Напишите свой вывод">${html(state.note)}</textarea></label>${b('save',draft?'Скачать условия (.txt)':'Скачать отчёт (.html)',false,!ready?'disabled':'')}<small>${notice||(!ready?'Выгрузка доступна только для полной поставки.':draft?'Сохранится описание выбранных правил и контрольные числа.':'В файле останутся фильтры, заказы и ваша записка. При открытии выбрана вся сеть.')}</small></div>`:''}`;
        if(focus)box.querySelector('[data-do="'+focus+'"]')?.focus({preventScroll:true});
        box._describe=()=>short+(ready?'':' Данные неполные.');
        box._save=()=>{
          if(!ready)return;
          if(draft)download(brief+'\n\nМоя проверка\n'+state.note+'\n','bi-brief.txt','text/plain');
          else{
            const safe=o=>JSON.stringify(o).replaceAll('<','\\u003c');
            const exportState={...state,snap:snapshot};
            const script='('+report.toString()+')(document.querySelector("main"),'+safe([rows])+',2,false,'+safe(exportState)+',"")';
            const page='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Утро управляющего · '+snapshot+'</title><style>body{background:#09111f;margin:0;padding:12px}main{max-width:880px;margin:auto}*{box-sizing:border-box}'+css+'</style><main></main><script>'+script+'<\/script></html>';
            download(page,'bi-report-'+snapshot.replace(':','')+'.html','text/html');
          }
        };
      }
      box.addEventListener('input',e=>{if(e.target.matches('textarea'))state.note=e.target.value});
      box.addEventListener('click',e=>{
        const target=e.target.closest('button[data-do]');if(!target)return;
        const op=target.dataset.do,[k,index]=op.split('-');notice='';
        if(k==='save'){box._save();return}
        if(k==='select'){selected=+index;drill=mode!==1;baseDay=false}
        else if(k==='all'){selected=-1;drill=false;baseDay=false}
        else if(k==='orders'){drill=!drill;baseDay=false}
        else if(k==='now'||k==='last')baseDay=k==='last';
        else if(k==='width')narrow=!narrow;
        else if(k==='reset'){state={...start};selected=-1;current=0;drill=false;narrow=false;baseDay=false}
        else if(['original','partial','fixed'].includes(k)){current=['original','partial','fixed'].indexOf(k);selected=-1;drill=false;baseDay=false}
        else if(['date','gross','compare','allow','chart','order','show'].includes(k))state[k]=+index;
        draw(k==='all'?'select-0':op);
      });
      draw();
      return {describe:()=>box._describe()};
    }
    const css=Array.from(document.querySelectorAll('style')).map(el=>el.textContent).join('\n').split('/* BI WORK START */')[1]?.split('/* BI WORK END */')[0]||'';
    return report(box,[[[31,3,3,"Парк",4000,"paid"],[32,3,3,"Река",3000,"paid"],[33,3,3,"Сад",2000,"paid"],[101,10,10,"Парк",4500,"paid"],[102,10,10,"Река",3000,"paid"],[103,10,10,"Сад",2500,"paid"],[171,17,17,"Парк",3000,"paid"],[172,17,17,"Парк",2000,"paid"],[173,17,17,"Река",2500,"paid"],[174,17,17,"Река",1500,"paid"],[175,17,17,"Сад",3000,"paid"],[241,24,25,"Парк",2000,"paid"],[242,24,24,"Парк",1000,"paid"],[243,24,24,"Парк",3000,"void"],[244,24,24,"Река",2500,"paid"],[245,24,24,"Река",1000,"paid"],[246,24,24,"Сад",3500,"paid"],[247,24,null,"Сад",500,"open"]]],2,true,{date:0,gross:0,compare:0,allow:0,chart:0,show:0,order:0,note:''},css);
  };

  window.PAGE={...page,widgets,scene,questions};
})();
