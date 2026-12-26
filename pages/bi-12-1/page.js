(function () {
  'use strict';
  const page = {"id":"bi-12-1","short":"BI 12.1","title":"Что решаем к восьми утра","where":"модуль BI, глава 12 «Итоговый проект. Утро управляющего», урок 12.1","aiData":"До планёрки полчаса. Управляющий просит назвать магазин, в который ему стоит позвонить первым. Прежде чем рисовать график, проверьте, как он понимает слово «продажи». Учебные файлы — base.csv, expected.csv, brief.md.","code":{"demo":{"title":"Сверка четырёх воскресений","badge":"Python 3.11","lang":"python","code":"import csv\n\ndef load(file):\n    with open(file, encoding='utf-8') as f:\n        return list(csv.DictReader(f))\n\nrows = load('base.csv')\nids = [r['id'] for r in rows]\nassert len(ids) == len(set(ids)) == 18\nfor check in load('expected.csv'):\n    day = check['day']\n    group = [r for r in rows if r['created'] == day]\n    assert len(group) == int(check['orders'])\n    live = [r for r in group if r['status'] == 'paid']\n    print(day, 'мая:', len(live), 'из', len(group),\n          'на', sum(int(r['rub']) for r in live), 'руб.')","out":"3 мая: 3 из 3 на 9000 руб.\n10 мая: 3 из 3 на 10000 руб.\n17 мая: 5 из 5 на 12000 руб.\n24 мая: 5 из 7 на 10000 руб."}},"glossary":{"t1":{"t":"База сравнения","en":"comparison baseline","d":"Значение, относительно которого считаем изменение."},"t2":{"t":"Единица наблюдения","en":"unit of observation","d":"Объект, которому соответствует одна запись исходной таблицы."},"t3":{"t":"Контрольный итог","en":"control total","d":"Независимо полученное число для проверки результата."}},"materials":[["base.csv","Заказы по состоянию на 25 мая, 07:30"],["expected.csv","Независимый контроль числа заказов по дню создания"],["brief.md","Письмо управляющего и бланк для ответа"],["practice.md","Самостоятельная работа и состав файлов"],["example.py","Проверка из урока"],["solution.py","Решение с пояснениями"],["bi-12-1-morning-brief.md","Урок в формате Markdown"]],"prompts":[["Уточнения","Сыграй управляющего. Выслушай мои вопросы до начала проекта и укажи, какая двусмысленность осталась."],["Описание таблиц","Проверь моё описание двух таблиц. Покажи, при каком соединении повторится контрольное число."]]};
  const figures = [["bars","Изменение с 17 до 24 мая",[["Парк",-2000],["Река",-500],["Сад",500]],"По дате создания · рубли",{"unit":" ₽"}],["timeline","Заказ № 241",[["24 мая","Оформлен в «Парке»"],["25 мая","Оплачен до 07:30"],["07:30","Уже входит в сумму"]],"День покупки — 24 мая"],["bars","«Парк» · за 24 мая",[["Действуют",3000],["Все оплаты",6000]],"Рубли · разница в одном заказе"],["bars","Изменение с 17 до 24 мая",[["Парк",1000],["Река",-500],["Сад",500]],"По дате создания · рубли",{"unit":" ₽"}],["pair","Действующие оплаты",[["Парк",5000,3000],["Река",4000,3500],["Сад",3000,3500]],"По дате оформления · рубли",{"names":["17 мая","24 мая"]}],["columns","Май · сумма в рублях",[["3",9000],["10",10000],["17",12000],["24",10000]],"Число месяца · срез 25 мая в 07:30"],["pair","Оформлено по воскресеньям",[["3 мая",3,3],["10 мая",3,3],["17 мая",5,5],["24 мая",7,7]],"Пробуем разные проверки для 24 мая",{"names":["Журнал","Проверка"]}],["cards","Контроль на 24 мая",[["Сумма","10 000 ₽"],["Изменение","−2 000 ₽"],["Оплачено","5 из 7"],["Сначала","Парк"]],"Сравниваем с 17 мая"],["bars","Изменение с 17 до 24 мая",[["Парк",-4000],["Река",-500],["Сад",500]],"По дате оплаты · рубли",{"unit":" ₽"}],["bars","Изменение с 17 до 24 мая",[["Парк",-1000],["Река",-500],["Сад",500]],"По дате оплаты · рубли",{"unit":" ₽"}],["table","№ 241 пришёл дважды",[["Сверка","Получено","Журнал"],["Строк",7,7],["Номеров",6,7],["Проверка",7,7]],"Оплаченный № 242 заменили копией № 241"],["pair","Оформлено по воскресеньям",[["3 мая",3,3],["10 мая",3,3],["17 мая",5,5],["24 мая",7,5]],"Пробуем разные проверки для 24 мая",{"names":["Журнал","Проверка"]}],["table","№ 241 пришёл дважды",[["Сверка","Получено","Журнал"],["Строк",7,7],["Номеров",6,7],["Проверка",5,7]],"Оплаченный № 242 заменили копией № 241"],["pair","Оформлено по воскресеньям",[["3 мая",3,3],["10 мая",3,3],["17 мая",5,5],["24 мая",7,49]],"Пробуем разные проверки для 24 мая",{"names":["Журнал","Проверка"]}],["table","№ 241 пришёл дважды",[["Сверка","Получено","Журнал"],["Строк",7,7],["Номеров",6,7],["Проверка",49,7]],"Оплаченный № 242 заменили копией № 241"]];
  const frames = [0,1,2,3,4,5,6,7].map(i=>figures[i]);
  const experiences = {"lab":{"title":"Кто первым услышит звонок","hint":"Измените дату и состав суммы. Найдите вариант, в котором сеть выросла, хотя один филиал потерял продажи.","axes":[["День",["Создания","Первой оплаты"]],["В сумму",["Действующие оплаты","Также отмены"]]],"states":[[0,"24 мая · 10 000 ₽ · первый звонок в «Парк»","№ 241 относится к дню создания и даёт 2 000 ₽. Отмена № 243 исключена."],[3,"24 мая · 13 000 ₽ · первый звонок в «Река»","№ 241 относится к дню создания и даёт 2 000 ₽. Включены 3 000 ₽ по отменённому № 243."],[8,"24 мая · 8 000 ₽ · первый звонок в «Парк»","№ 241 оплатили 25-го. В этом расчёте воскресенье его теряет. Отмена № 243 исключена."],[9,"24 мая · 11 000 ₽ · первый звонок в «Парк»","№ 241 оплатили 25-го. В этом расчёте воскресенье его теряет. Включены 3 000 ₽ по отменённому № 243."]],"extra":{}},"test":{"title":"Что именно проверяет журнал","hint":"Смените способ подсчёта для последнего воскресенья. Предыдущие три уже проверены.","axes":[["Взять",["Все заказы","Только оплаченные","Сумму после соединения"]],["Файл",["Исходный","Подмена номера"]]],"states":[[6,"За 24 мая в проверке 7 · в журнале 7","Сверили все номера до отбора по статусу. Только по числу нельзя установить состав заказов."],[10,"Шесть разных номеров вместо семи","Пропал № 242. Обе покупки оплачены. Число строк и число оплат прежние, сумма завышена на 1 000 ₽. Нужно проверить и номера."],[11,"За 24 мая в проверке 5 · в журнале 7","Мы посчитали лишь оплаченные. В файле есть ещё отмена и заказ без оплаты. Только по числу нельзя установить состав заказов."],[12,"Шесть разных номеров вместо семи","Пропал № 242. Обе покупки оплачены. Число строк и число оплат прежние, сумма завышена на 1 000 ₽. Пять оплат не подтверждают полноту."],[13,"За 24 мая в проверке 49 · в журнале 7","Значение 7 повторилось у каждого заказа. Складывать его по строкам здесь нельзя. Только по числу нельзя установить состав заказов."],[14,"Шесть разных номеров вместо семи","Пропал № 242. Обе покупки оплачены. Число строк и число оплат прежние, сумма завышена на 1 000 ₽. Семикратное повторение итога маскирует состав."]],"extra":{}}};
  const questions = {
    q1: {"sec":"method","q":"Заказ № 241 на 2 000 ₽ оформили 24 мая, а оплатили 25-го до подготовки отчёта. Управляющий относит оплаченные заказы ко дню оформления. Куда попадёт сумма?","opts":[["К 24 мая",1],["К 25 мая"],["Исключить из обоих дней"]],"why":"Покупка оформлена 24-го, а к моменту подготовки отчёта уже оплачена."},
    q2: {"sec":"check","q":"В первом варианте управляющий собирался звонить в «Парк». Почему при подсчёте всех поступивших оплат вместо действующих заказов первым в списке стала «Река»?","opts":[["Из расчёта исключили покупки «Сада»"],["В «Парк» вернули отменённые 3 000 ₽",1],["Из «Реки» убрали неоплаченный заказ"]],"why":"При включении всех платежей «Парк» растёт. У «Реки» остаётся снижение на 500 ₽."},
    q3: {"sec":"check","q":"В журнале за 24 мая семь оформленных заказов всех магазинов. Когда сверять с семёркой число строк отчёта?","opts":[["После отбора действующих оплат"],["После выбора одного магазина"],["До обоих отборов",1]],"why":"Журнал содержит все оформленные заказы за день."},
    q4: {"sec":"check","q":"Если оставить в коде только проверку len(set(ids)) == 18, что она подтвердит?","opts":[["В списке 18 разных номеров",1],["В каждом магазине по 6 заказов"],["В списке ровно 18 строк"]],"why":"Множество содержит 18 разных номеров. Список при этом может быть длиннее из-за повторов. В полном выражении от них защищает дополнительная проверка len(ids) == len(set(ids)).","lang":"python","code":"assert len(ids) == len(set(ids)) == 18"},
    q5: {"sec":"check","q":"Заказы за 17 и 24 мая видны только на утро 25-го. Как сравнить их статусы через одинаковое время после закрытия?","opts":[["Сравнить по дате оформления на 25 мая"],["Взять отдельный срез на утро после каждой смены",1],["Исключить все отменённые к 25 мая заказы"]],"why":"Для смены 17 мая нужен срез на утро 18-го, для смены 24 мая — на утро 25-го. В единственном срезе у старых заказов было больше времени на оплату или отмену."}
  };
  const widgets = {};
  Object.entries(experiences).forEach(([name,data]) => {
    data.states = data.states.map(([index,a,b]) => [figures[index],a,b]);
    widgets[name] = (box,api) => BICharts.mount(box,api,data,page.id+'-'+name);
  });
  const scene = {
    info: "Задание управляющего",
    aiNote: page.aiData,
    steps: [{"title":"Первый звонок","body":"<p>Сравним суммы заказов с&nbsp;действующей оплатой за&nbsp;два воскресенья. Начнём с&nbsp;самого большого снижения в&nbsp;рублях.<\/p>","dur":3800},{"title":"Заказы или платежи","body":"<p>Покупатель оформил заказ в&nbsp;воскресенье вечером, а&nbsp;оплатил в&nbsp;понедельник. На&nbsp;момент проверки управляющий уже ждёт эту сумму в&nbsp;отчёте.<\/p>","dur":3800},{"title":"Отмена на три тысячи","body":"<p>У&nbsp;№&nbsp;243 есть день платежа, но&nbsp;заказ отменён. Если взять все проведённые платежи, «Парк» получит дополнительные три тысячи.<\/p>","dur":3800},{"title":"Другой ответ","body":"<p>С&nbsp;отменой у&nbsp;«Парка» рост на&nbsp;тысячу. В&nbsp;этом варианте единственный отрицательный вклад у&nbsp;«Реки».<\/p>","dur":3800},{"title":"Вернёмся к письму","body":"<p>Нас интересуют оплаченные заказы, которые покупатели всё ещё ждут. Сверим три изменения с&nbsp;общим итогом.<\/p>","dur":3800},{"title":"Четыре воскресенья","body":"<p>Сравним 24&nbsp;мая с&nbsp;предыдущим воскресеньем, 17&nbsp;мая. По&nbsp;данным за&nbsp;3 и&nbsp;10&nbsp;мая проверим, как менялись продажи с&nbsp;начала месяца.<\/p>","dur":3800},{"title":"Сверка до фильтра","body":"<p>За&nbsp;24&nbsp;мая в&nbsp;файле должно быть семь заказов. В&nbsp;эти семь входят и&nbsp;заказ, который отменили, и&nbsp;тот, который ещё не&nbsp;оплатили.<\/p>","dur":3800},{"title":"Запишем ожидания","body":"<p>Сохраним итог, число оплат и&nbsp;границы расчёта. Если поставка неполная, останемся на&nbsp;последней проверенной версии.<\/p>","dur":3800}],
    parts: [{"n":"01","name":"Письмо","s":[0,1]},{"n":"02","name":"Исключения","s":[2,3]},{"n":"03","name":"Выбор","s":[4,5]},{"n":"04","name":"Передача","s":[6,7]}],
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
    return report(box,[[[31,3,3,"Парк",4000,"paid"],[32,3,3,"Река",3000,"paid"],[33,3,3,"Сад",2000,"paid"],[101,10,10,"Парк",4500,"paid"],[102,10,10,"Река",3000,"paid"],[103,10,10,"Сад",2500,"paid"],[171,17,17,"Парк",3000,"paid"],[172,17,17,"Парк",2000,"paid"],[173,17,17,"Река",2500,"paid"],[174,17,17,"Река",1500,"paid"],[175,17,17,"Сад",3000,"paid"],[241,24,25,"Парк",2000,"paid"],[242,24,24,"Парк",1000,"paid"],[243,24,24,"Парк",3000,"void"],[244,24,24,"Река",2500,"paid"],[245,24,24,"Река",1000,"paid"],[246,24,24,"Сад",3500,"paid"],[247,24,null,"Сад",500,"open"]]],1,true,{date:0,gross:0,compare:0,allow:0,chart:0,show:0,order:0,note:''},css);
  };

  window.PAGE={...page,widgets,scene,questions};
})();
