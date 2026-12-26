(function () {
  'use strict';
  const page = {"id":"bi-12-3","short":"BI 12.3","title":"Защита на новой поставке","where":"модуль BI, глава 12 «Итоговый проект. Утро управляющего», урок 12.3","aiData":"До планёрки двадцать минут. В новой выгрузке пересмотрены продажи за 17 мая, а итог за 24-е выглядит подозрительно низким. Что оставить на экране и какой звонок можно отложить? Учебные файлы — base.csv, expected.csv, partial.csv, fixed.csv, decision.md.","code":{"demo":{"title":"Какие заказы исчезли и какие изменились","badge":"Python 3.11","lang":"python","code":"import csv\n\ndef load(file):\n    with open(file, encoding='utf-8') as f:\n        return list(csv.DictReader(f))\n\nrows = load('base.csv')\ndef by_id(items):\n    result = {r['id']: r for r in items}\n    assert len(result) == len(items)\n    return result\n\nold = by_id(rows)\nfor file in ['partial.csv', 'fixed.csv']:\n    new = by_id(load(file))\n    print(file, 'пропали', sorted(old.keys() - new.keys()),\n          'добавлены', sorted(new.keys() - old.keys()))\n    for k in sorted(old.keys() & new.keys()):\n        for field in old[k]:\n            if old[k][field] != new[k][field]:\n                print(k, field, old[k][field], '→', new[k][field])","out":"partial.csv пропали ['246', '247'] добавлены []\n172 status paid → void\nfixed.csv пропали [] добавлены []\n172 status paid → void"}},"glossary":{"t1":{"t":"Контрольная поставка","en":"test delivery","d":"Набор данных, на котором проверяют заранее согласованные правила отчёта."},"t2":{"t":"Последняя полная версия","en":"last complete snapshot","d":"Проверенное состояние данных, которое можно показать с исходной отметкой времени."},"t3":{"t":"Пересмотр","en":"revision","d":"Изменение уже показанного значения после получения новых сведений."}},"materials":[["base.csv","Заказы по состоянию на 25 мая, 07:30"],["expected.csv","Независимый контроль числа заказов по дню создания"],["partial.csv","Пробная поставка в 07:40"],["fixed.csv","Исправленная поставка в 07:50"],["decision.md","Вопросы к защите и состав готовой работы"],["practice.md","Самостоятельная работа и состав файлов"],["example.py","Проверка из урока"],["solution.py","Решение с пояснениями"],["bi-12-3-morning-handover.md","Урок в формате Markdown"]],"prompts":[["Защита отчёта","Спроси меня как управляющий, почему изменился прошлый итог и можно ли уже действовать. Попроси подтвердить ответ заказами."],["Проверка работы","Оцени мою записку по трём пунктам. Проверь время, основания для публикации и границу между фактом и предположением."]]};
  const figures = [["pair","Полные суммы · 07:30",[["Парк",5000,3000],["Река",4000,3500],["Сад",3000,3500]],"Срез 25 мая · рубли",{"names":["17 мая","24 мая"],"max":5000}],["pair","Количество заказов",[["17 мая",5,5],["24 мая",7,5]],"До отбора по статусу · 07:40",{"names":["Должно быть","В файле"]}],["table","Сверка с исходными номерами",[["Номер","07:30","Проверка"],["172","Оплачен","Отменён"],["246","Оплачен","Нет строки"],["247","Открыт","Нет строки"]],"Проверяем срез 07:40"],["flow","Проверка в 07:40",[["Сумма за 24 мая","В файле пока 6 500 ₽"],["Нет № 246 и № 247","Запрашиваем полный файл"],["Управляющему","Срез 07:30 и предупреждение"]],"Решите, что надо проверить дальше"],["table","Сверка с исходными номерами",[["Номер","07:30","Проверка"],["172","Оплачен","Отменён"],["246","Оплачен","Оплачен"],["247","Открыт","Открыт"]],"Проверяем срез 07:50"],["pair","До и после новой поставки",[["17 мая",12000,10000],["24 мая",10000,10000]],"Суммы сети в рублях",{"names":["07:30","07:50"]}],["bars","Кому звонить · 07:50",[["Парк",0],["Река",-500],["Сад",500]],"Вклад в изменение по сети · рубли",{"unit":" ₽","min":-2000,"max":1000}],["cards","Сводка для планёрки",[["Срез","07:50"],["Изменение","0 ₽"],["Оплачено","5 из 7"],["Первый звонок","Река"]],"Сравнение 24 и 17 мая"],["pair","Количество заказов",[["17 мая",5,5],["24 мая",7,7]],"До отбора по статусу · 07:30",{"names":["Должно быть","В файле"]}],["table","Сверка с исходными номерами",[["Номер","07:30","Проверка"],["172","Оплачен","Оплачен"],["246","Оплачен","Оплачен"],["247","Открыт","Открыт"]],"Проверяем срез 07:30"],["pair","Количество заказов",[["17 мая",5,5],["24 мая",7,7]],"До отбора по статусу · 07:50",{"names":["Должно быть","В файле"]}],["bars","Кому звонить · 07:30",[["Парк",-2000],["Река",-500],["Сад",500]],"Вклад в изменение по сети · рубли",{"unit":" ₽","min":-2000,"max":1000}],["pair","Полные суммы · 07:50",[["Парк",3000,3000],["Река",4000,3500],["Сад",3000,3500]],"Срез 25 мая · рубли",{"names":["17 мая","24 мая"],"max":5000}]];
  const frames = [0,1,2,3,4,5,6,7].map(i=>figures[i]);
  const experiences = {"lab":{"title":"Пропуск или изменение","hint":"Проверьте сначала число заказов, затем конкретные номера. Назовите допустимое время на экране управляющего.","axes":[["Файл",["07:30","07:40","07:50"]],["Проверить",["Число строк","Три номера"]]],"states":[[8,"07:30 · полный набор","Для проверки есть все исходные номера."],[9,"07:30 · полный набор","Для проверки есть все исходные номера."],[1,"07:40 · обновление отложено","Шестнадцать строк. Запросите № 246 и № 247, прежде чем заменять проверенную версию."],[2,"07:40 · обновление отложено","Шестнадцать строк. Запросите № 246 и № 247, прежде чем заменять проверенную версию."],[10,"07:50 · полный набор","Все исходные номера вернулись. Подтверждена только смена статуса № 172."],[4,"07:50 · полный набор","Все исходные номера вернулись. Подтверждена только смена статуса № 172."]],"extra":{}},"test":{"title":"Два полных выпуска","hint":"Сравните вклады и суммы. У какого филиала изменилась только база?","axes":[["Утро 25 мая",["07:30","07:50"]],["Вид",["Два воскресенья","Разность"]]],"states":[[0,"Сеть · 12 000 ₽ → 10 000 ₽","На 07:30 крупнейшее снижение у «Парка». У «Реки» тоже есть потеря."],[11,"Сеть · 12 000 ₽ → 10 000 ₽","На 07:30 крупнейшее снижение у «Парка». У «Реки» тоже есть потеря."],[12,"Сеть · 10 000 ₽ → 10 000 ₽","«Парк» сравнялся со своей базой, у «Реки» осталось снижение на 500 ₽. У «Сада» рост на 500 ₽."],[6,"Сеть · 10 000 ₽ → 10 000 ₽","«Парк» сравнялся со своей базой, у «Реки» осталось снижение на 500 ₽. У «Сада» рост на 500 ₽."]],"extra":{"prompt":"Что вы скажете управляющему?","placeholder":"На какое время проверены данные? Что изменилось и кому звонить?","sample":"На 07:50 обе даты дают 10 000 ₽. Подтвердилась отмена № 172 за 17 мая. Начнём с «Реки», там снижение на 500 ₽. Причину ещё предстоит выяснить."}}};
  const questions = {
    q1: {"sec":"method","q":"В файле на 07:30 заказ № 246 оплачен, а в выгрузке на 07:40 его нет. Какой вывод подтверждён?","opts":[["Заказ успели отменить"],["Новый статус неизвестен",1],["Оплата осталась в силе"]],"why":"Пропавший заказ мог остаться оплаченным. Чтобы подтвердить отмену, нужна строка с новым статусом."},
    q2: {"sec":"check","q":"В полных выгрузках продажи за 24 мая совпали. Почему после исправления данных падение к 17 мая исчезло?","opts":[["Продажи за 24 мая выросли"],["Из отчёта убрали филиал"],["Снизилась база за 17 мая",1]],"why":"После отмены № 172 база снизилась с 12 000 до 10 000 ₽. За 24 мая в полных файлах суммы одинаковы."},
    q3: {"sec":"check","q":"На 07:30 есть полный проверенный срез, а в 07:40 пропал один заказ. Что показать управляющему до выяснения причин?","opts":[["Срез 07:30 с пометкой о задержке",1],["Срез 07:40, считая заказ отменённым"],["Срез 07:40 с прежним статусом заказа"]],"why":"Сложив версии, мы не узнаем, какой статус у пропавшего заказа."},
    q4: {"sec":"check","q":"Какие заказы цикл сравнит при таком отборе ключей?","opts":[["Только исчезнувшие из нового файла"],["Присутствующие в обоих файлах",1],["Все из старого и нового файлов"]],"why":"Пересечение ключей оставляет пары, у которых есть обе записи для сравнения.","lang":"python","code":"for k in sorted(old.keys() & new.keys()):"},
    q5: {"sec":"check","q":"В обновлённом отчёте продажи «Парка» не изменились, «Реки» упали на 500 ₽, «Сада» выросли на 500 ₽. Кому звонить по поводу снижения?","opts":[["В «Парк», там было падение до сверки"],["Никому, ведь итог сети не изменился"],["В «Реку», там продажи упали",1]],"why":"В «Реке» продажи снизились на пятьсот рублей, в «Саду» выросли на столько же. Увидеть снижение можно, только если сравнить магазины по отдельности."}
  };
  const widgets = {};
  Object.entries(experiences).forEach(([name,data]) => {
    data.states = data.states.map(([index,a,b]) => [figures[index],a,b]);
    widgets[name] = (box,api) => BICharts.mount(box,api,data,page.id+'-'+name);
  });
  const scene = {
    info: "Защита отчёта",
    aiNote: page.aiData,
    steps: [{"title":"Первая проверенная версия","body":"<p>Зафиксируем исходные суммы. В&nbsp;семь тридцать сравнение указывало на&nbsp;снижение в&nbsp;«Парке».<\/p>","dur":3800},{"title":"Через десять минут","body":"<p>За&nbsp;последнее воскресенье пришло пять строк вместо семи. Для&nbsp;прошлого воскресенья количество сходится.<\/p>","dur":3800},{"title":"Два разных события","body":"<p>Отмена есть в&nbsp;данных. О&nbsp;двух покупках из&nbsp;«Сада» сведений нет. Нельзя считать, что их тоже отменили.<\/p>","dur":3800},{"title":"Пауза перед выпуском","body":"<p>Можно исследовать расхождение внутри команды. Обновлять экран к&nbsp;планёрке ещё рано.<\/p>","dur":3800},{"title":"10 минут до планёрки","body":"<p>Поступил полный файл. Теперь видно, что заказ №&nbsp;246 на&nbsp;3&nbsp;500&nbsp;₽ по-прежнему оплачен.<\/p>","dur":3800},{"title":"Изменилась другая дата","body":"<p>В&nbsp;обоих полных файлах сумма за&nbsp;24&nbsp;мая равна десяти тысячам рублей. Изменился итог за&nbsp;17&nbsp;мая. Из-за&nbsp;отмены заказа №&nbsp;172 он уменьшился на&nbsp;две тысячи.<\/p>","dur":3800},{"title":"Один минус при равном итоге","body":"<p>Потеря «Реки» сохранилась. Её компенсировал рост «Сада». Звонок в&nbsp;«Парк» по&nbsp;поводу снижения больше не&nbsp;нужен.<\/p>","dur":3800},{"title":"Восемь утра","body":"<p>Подготовим отчёт за&nbsp;четыре воскресенья и&nbsp;короткий вывод. Проверьте номер отмены и&nbsp;время последнего полного файла.<\/p>","dur":3800}],
    parts: [{"n":"01","name":"Ожидания","s":[0,1]},{"n":"02","name":"Проверка","s":[2,3]},{"n":"03","name":"Исправление","s":[4,5]},{"n":"04","name":"Решение","s":[6,7]}],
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
    return report(box,[[[31,3,3,"Парк",4000,"paid"],[32,3,3,"Река",3000,"paid"],[33,3,3,"Сад",2000,"paid"],[101,10,10,"Парк",4500,"paid"],[102,10,10,"Река",3000,"paid"],[103,10,10,"Сад",2500,"paid"],[171,17,17,"Парк",3000,"paid"],[172,17,17,"Парк",2000,"paid"],[173,17,17,"Река",2500,"paid"],[174,17,17,"Река",1500,"paid"],[175,17,17,"Сад",3000,"paid"],[241,24,25,"Парк",2000,"paid"],[242,24,24,"Парк",1000,"paid"],[243,24,24,"Парк",3000,"void"],[244,24,24,"Река",2500,"paid"],[245,24,24,"Река",1000,"paid"],[246,24,24,"Сад",3500,"paid"],[247,24,null,"Сад",500,"open"]],[[31,3,3,"Парк",4000,"paid"],[32,3,3,"Река",3000,"paid"],[33,3,3,"Сад",2000,"paid"],[101,10,10,"Парк",4500,"paid"],[102,10,10,"Река",3000,"paid"],[103,10,10,"Сад",2500,"paid"],[171,17,17,"Парк",3000,"paid"],[172,17,17,"Парк",2000,"void"],[173,17,17,"Река",2500,"paid"],[174,17,17,"Река",1500,"paid"],[175,17,17,"Сад",3000,"paid"],[241,24,25,"Парк",2000,"paid"],[242,24,24,"Парк",1000,"paid"],[243,24,24,"Парк",3000,"void"],[244,24,24,"Река",2500,"paid"],[245,24,24,"Река",1000,"paid"]],[[31,3,3,"Парк",4000,"paid"],[32,3,3,"Река",3000,"paid"],[33,3,3,"Сад",2000,"paid"],[101,10,10,"Парк",4500,"paid"],[102,10,10,"Река",3000,"paid"],[103,10,10,"Сад",2500,"paid"],[171,17,17,"Парк",3000,"paid"],[172,17,17,"Парк",2000,"void"],[173,17,17,"Река",2500,"paid"],[174,17,17,"Река",1500,"paid"],[175,17,17,"Сад",3000,"paid"],[241,24,25,"Парк",2000,"paid"],[242,24,24,"Парк",1000,"paid"],[243,24,24,"Парк",3000,"void"],[244,24,24,"Река",2500,"paid"],[245,24,24,"Река",1000,"paid"],[246,24,24,"Сад",3500,"paid"],[247,24,null,"Сад",500,"open"]]],3,true,{date:0,gross:0,compare:0,allow:0,chart:0,show:0,order:0,note:''},css);
  };

  window.PAGE={...page,widgets,scene,questions};
})();
