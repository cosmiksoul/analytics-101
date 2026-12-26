(function() {
'use strict';
const orders=[{"order_id":"1032","day":"2026-03-06","amount":"5720","log":[[6,"18:34:10","created"],[6,"19:04:10","paid"],[9,"07:04:10","cancelled"]],"s09":"paid","s10":"cancelled","s12":"cancelled"},{"order_id":"1037","day":"2026-03-06","amount":"690","log":[[6,"12:38:46","created"],[6,"13:18:46","paid"],[6,"15:18:46","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1071","day":"2026-03-06","amount":"7480","log":[[6,"23:33:31","created"],[6,"23:56:31","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1153","day":"2026-03-06","amount":"8030","log":[[6,"15:43:18","created"],[6,"16:15:18","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1180","day":"2026-03-06","amount":"6900","log":[[6,"20:59:47","created"],[6,"21:27:47","paid"],[7,"08:27:47","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1181","day":"2026-03-06","amount":"2500","log":[[6,"18:44:11","created"],[6,"19:22:11","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1193","day":"2026-03-06","amount":"3510","log":[[6,"13:35:38","created"],[6,"13:54:38","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1197","day":"2026-03-06","amount":"4810","log":[[6,"12:53:46","created"],[6,"13:02:46","paid"],[8,"04:02:46","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1016","day":"2026-03-07","amount":"8460","log":[[7,"14:13:06","created"],[7,"14:35:06","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1067","day":"2026-03-07","amount":"3790","log":[[7,"13:52:21","created"],[7,"14:15:21","paid"],[8,"00:15:21","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1154","day":"2026-03-07","amount":"450","log":[[7,"14:24:46","created"],[7,"14:43:46","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1188","day":"2026-03-07","amount":"3340","log":[[7,"23:23:03","created"],[7,"23:41:03","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1202","day":"2026-03-07","amount":"4730","log":[[7,"21:14:40","created"],[7,"21:39:40","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1017","day":"2026-03-08","amount":"2860","log":[[8,"16:54:49","created"],[8,"16:57:49","paid"],[11,"14:57:49","cancelled"]],"s09":"paid","s10":"paid","s12":"cancelled"},{"order_id":"1068","day":"2026-03-08","amount":"4460","log":[[8,"23:38:59","created"],[9,"00:09:59","paid"]],"s09":"created","s10":"paid","s12":"paid"},{"order_id":"1082","day":"2026-03-08","amount":"2040","log":[[8,"10:25:42","created"],[8,"10:52:42","paid"]],"s09":"paid","s10":"paid","s12":"paid"}];
const content={"id":"bi-1-1","short":"BI 1.1","title":"Почему изменились продажи за 6 марта","where":"модуль BI, глава 01 «Читаем утренний отчёт», урок 1.1","aiData":"16 заказов учебного магазина за 6–8 марта 2026 года. Срезы на начало 9, 10 и 12 марта. Учитываем заказы со статусом paid на дату среза по дню оформления.","code":{"demo":{"title":"Какие заказы изменили итог за 6 марта","badge":"Python 3.11","lang":"python","code":"import csv\n\nbefore = after = 0\nwith open(\"orders.csv\", encoding=\"utf-8\") as file:\n    for row in csv.DictReader(file):\n        if row[\"day\"] != \"2026-03-06\":\n            continue\n        amount = int(row[\"amount\"])\n        old = amount if row[\"s09\"] == \"paid\" else 0\n        new = amount if row[\"s10\"] == \"paid\" else 0\n        before += old\n        after += new\n        if new != old:\n            print(row[\"order_id\"], new - old)\nprint(before, after, after - before)","out":"1032 -5720\n27240 21520 -5720"}},"glossary":{"t1":{"t":"Срез","en":"snapshot","d":"Состояние данных на выбранный момент. В нашем отчёте учитываются события строго до полуночи, с которой начинается указанная дата."},"t2":{"t":"Показатель","en":"metric","d":"Число с правилом расчёта. Правило задаёт, что считать, в каких единицах и какие записи брать."},"t3":{"t":"Витрина","en":"data mart","d":"Таблица или набор таблиц, подготовленных для определённого круга вопросов. Здесь одна строка содержит итог дня в одной версии отчёта."},"t4":{"t":"Детализация","en":"drill-through","d":"Переход от итога к записям, из которых он получен, с сохранением условий отбора."},"t5":{"t":"Сверка","en":"reconciliation","d":"Сравнение двух расчётов по одинаковым условиям. Расхождение ищут по ключам и значениям отдельных строк."}},"materials":[["orders.csv","16 заказов и их статусы на три даты"],["daily.csv","Дневные суммы и количество заказов на каждую дату"],["practice.md","Условие и словарь полей"],["solution.py","Проверка самостоятельной работы с пояснением"],["events.csv","История статусов с точным временем события"],["example.py","Расчёт из урока"],["bi-1-1-sales-snapshot.md","Текст урока в Markdown"]],"prompts":[["Подсказка к сверке","Я путаю день заказа и момент наблюдения. Задайте один вопрос про № 1032, чтобы я сам нашёл причину расхождения."],["Проверка сообщения","Прочитайте моё объяснение для управляющего. Выделите в нём утверждения, которых нельзя проверить по журналу статусов."]]};
const steps=[{"title":"Письмо от 9 марта","body":"<p>Заказы оформлены 6&nbsp;марта. Пять покупок отмечены как оплаченные. Сумма в&nbsp;письме&nbsp;— 27&nbsp;240&nbsp;₽.<\/p>","dur":3600},{"title":"Письмо от 10 марта","body":"<p>На&nbsp;экране тот же день. Сумма стала меньше на&nbsp;5&nbsp;720&nbsp;₽. Сначала сравним моменты наблюдения.<\/p>","dur":3600},{"title":"Чек № 1032","body":"<p>Вечером 6&nbsp;марта покупатель оформил заказ на&nbsp;5&nbsp;720&nbsp;₽. Спустя полчаса магазин получил подтверждение оплаты.<\/p>","dur":3600},{"title":"Отмена после полуночи","body":"<p>9&nbsp;марта в&nbsp;07:04 в&nbsp;журнале появилась отмена. В&nbsp;первую версию эта запись ещё не&nbsp;попала.<\/p>","dur":3600},{"title":"До отмены","body":"<p>Из&nbsp;восьми заказов пять вошли в&nbsp;сумму. Сложите четыре неизменные покупки и&nbsp;выделенные 5&nbsp;720&nbsp;₽.<\/p>","dur":3600},{"title":"После отмены","body":"<p>Во&nbsp;втором письме остались четыре покупки. Сумма по&nbsp;ним та же, что и&nbsp;накануне.<\/p>","dur":3600},{"title":"Разница по номеру","body":"<p>Только у&nbsp;№&nbsp;1032 вклад в&nbsp;продажи изменился. Вместо 5&nbsp;720&nbsp;₽ у&nbsp;него теперь ноль.<\/p>","dur":3600},{"title":"Ответ для совещания","body":"<p>В&nbsp;отчёте верная сумма на&nbsp;начало 10&nbsp;марта. Вопрос о&nbsp;возврате денег требует отдельной выписки.<\/p>","dur":3600}],parts=[{"n":"01","name":"Два письма","s":[0,1]},{"n":"02","name":"История заказа","s":[2,3]},{"n":"03","name":"Сверка","s":[4,5]},{"n":"04","name":"Объяснение","s":[6,7]}];
const questions={
    q1: {"sec":"method","q":"Из тех же восьми заказов сегодня оплачено на один меньше, чем вчера. Сколько заказов сменили статус между срезами?","opts":[["Ровно один заказ из восьми"],["Не меньше одного, точного числа нет",1],["Ровно два заказа из восьми"]],"why":"Две отмены и одна новая оплата тоже уменьшают число оплаченных заказов на один. Чтобы узнать точное число изменений, сравните заказы по номерам."},
    q2: {"sec":"check","q":"Заказ № 1032 оплатили 6 марта и отменили 9 марта в 07:04. Какой статус увидим в срезе на 00:00 9 марта?","opts":[["Оплачен",1],["Отменён"],["Только создан"]],"why":"Покупку оплатили 6 марта. Отмена пришла после полуночи 9 марта. Отметка о создании старше обеих записей."},
    q3: {"sec":"check","q":"В двух срезах за 6 марта продажи составили 27 240 и 21 520 ₽. В обоих срезах есть одни и те же четыре покупки. Что получится, если сложить суммы?","opts":[["Общая стоимость уникальных заказов"],["Сумма всех оплат и возвратов"],["Двойной учёт четырёх покупок",1]],"why":"Четыре покупки входят в обе версии. При сложении мы учтём их дважды. Данных обо всей неделе и банковских операциях здесь нет."},
    q4: {"sec":"check","q":"Какое значение получит переменная new, если в s10 стоит cancelled?","opts":[["−amount"],["0",1],["old"]],"why":"Выражение возвращает стоимость только для paid. Отрицательным может оказаться изменение new − old. Переменная old вычисляется отдельно.","lang":"python","code":"new = amount if row[\"s10\"] == \"paid\" else 0"},
    q5: {"sec":"check","q":"Для каждого заказа известны цена, статус и время смены статуса. Часть событий пришла с задержкой. Что ещё нужно, чтобы восстановить вчерашний отчёт?","opts":[["Время загрузки каждой записи",1],["Время последнего платежа за день"],["Время создания каждого заказа"]],"why":"Вчерашний отчёт мог ещё не знать об отмене, которая уже произошла. Время загрузки покажет, была ли запись в системе к моменту расчёта."}
};
const dayOf = o=>Number(o.day.slice(-2));
const group = d=>orders.filter(o=>dayOf(o)===d);
const dates = [6,7,8], cuts=[9,10,12];
const key = c=>'s'+String(c).padStart(2,'0');
const paid = (o,c)=>o[key(c)]==='paid';
const money = (o,c)=>paid(o,c)?Number(o.amount):0;
const sum = a=>a.reduce((x,y)=>x+y,0);
const total = (d,c)=>sum(group(d).map(o=>money(o,c)));
const num=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');
const rub=x=>num(x)+'\u00a0₽';
const sign=x=>x===0?'0':(x<0?'−':'+')+num(Math.abs(x));
const pct=x=>(100*x).toFixed(2).replace(/\.00$/,'').replace('.',',')+'%';
const labels={created:'Создан',paid:'Оплачен',cancelled:'Отменён'};
const ink='#f2f6ff',mut='#b3c2d8',mint='#55e0c1',gold='#ffbd78',lilac='#bca7ff',line='#40516a',base='#111d31';
const t=(x,y,text,size=14,color=ink,anchor='start',weight=500)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" style="font:${weight} ${size}px var(--ui);font-variant-numeric:tabular-nums">${text}</text>`;
const bar=(x,y,w,h,fill,r=4,attrs='')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${h}" rx="${r}" fill="${fill}" ${attrs}/>`;
const dot=(x,y,r,fill,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
const rule=(x,y,a,b,color=line,w=1,dash='')=>`<path d="M ${x} ${y} L ${a} ${b}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
const svg=(s,label,h=310)=>`<svg role="img" aria-label="${label}" viewBox="0 0 360 ${h}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
const footer=(a,b,color=mint)=>bar(8,260,344,44,base,9)+bar(8,270,3,24,color,1)+t(20,278,a,13,mut)+t(20,295,b,14,color,'start',650);
const ttl=(x,a,b)=>t(x,20,a,13,mut)+t(x,47,b,21,ink,'start',650);
const ctrl=(name,label,opts,value)=>`<div class="bi-set" role="group" aria-label="${label}"><strong>${label}</strong><div>${opts.map(v=>{let [val,txt]=Array.isArray(v)?v:[v,v];return `<button type="button" data-k="${name}" data-v="${val}" aria-pressed="${Array.isArray(value)?value.includes(val):value===val}">${txt}</button>`}).join('')}</div></div>`;
const cutOpts=cuts.map(c=>[c,c+' марта']);
const dayOpts=dates.map(c=>[c,c+' марта']);
function widget(box,title,hint,init,change,view){
  box.innerHTML=`<div class="block-hd"><span class="t">${title}<i>опыт</i></span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div><div class="bi-ui"><p class="bi-hint">${hint}</p><div class="bi-work"></div></div><div class="status" role="status" aria-live="polite"></div>`;
  const work=box.querySelector('.bi-work'), status=box.querySelector('.status');
  let s=init();
  function draw(){
    const [content,answer]=view(s);
    work.innerHTML=content;
    status.textContent=answer;
  }
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-reset')){s=init();draw();return;}
    if(!b.dataset.k)return;
    const {k,v}=b.dataset;
    change(s,k,Number(v));draw();
    const next=work.querySelector(`[data-k="${k}"][data-v="${v}"]`);
    if(next)next.focus({preventScroll:true});
  });
  draw();
  return {describe:()=>[title,...Array.from(work.querySelectorAll('.bi-set'),o=>o.querySelector('strong').textContent+' — '+Array.from(o.querySelectorAll('[aria-pressed=true]'),e=>e.textContent).join(', ')),status.textContent].join('. ')};
}
const setState=(s,k,v)=>{s[k]=v};
const multi=(s,k,v)=>{if(k!=='days')s[k]=v;else s.days=s.days.includes(v)?s.days.filter(x=>x!==v):[...s.days,v].sort()};
const stat=(a,b,c='')=>`<div class="bi-value"><span>${a}</span><b>${b}</b>${c?`<small>${c}</small>`:''}</div>`;
const row=a=>`<div class="bi-results">${a.join('')}</div>`;
const result=(head,text)=>`<div class="bi-answer"><strong>${head}</strong><p>${text}</p></div>`;

function scene(k,p){
  const first=[0,2,4].includes(k),c=first?9:10;
  if(k===2||k===3){
    const stop=k===2?2:3;
    let s=ttl(12,'ИСТОРИЯ ПОКУПКИ  /  5 720 ₽','Заказ № 1032');
    const events=[['6 марта','18:34','Оформлен',mut],['6 марта','19:04','Оплачен',mint],['9 марта','00:00','Первый срез',lilac],['9 марта','07:04','Отменён',gold],['10 марта','00:00','Второй срез',lilac]];
    const last=stop===2?2:4;
    s+=rule(163,76,163,232,line,3)+rule(163,76,163,76+39*last*p,mint,3);
    events.forEach(([date,time,a,col],i)=>{
      const y=76+i*39,shown=i<=last,clr=shown?col:'#7687a0';
      s+=t(12,y+5,date,14,shown?ink:mut)+t(137,y+5,time,14,clr,'end')+dot(163,y,7,base,`stroke="${clr}" stroke-width="2"`)+ (i<=last*p?dot(163,y,3.8,clr):'')+t(185,y+5,a,15,clr,'start',600);
    });
    return s+footer('Что известно к началу '+(k===2?'9':'10')+' марта',k===2?'В сумму входят 5 720 ₽':'Вклад заказа теперь равен нулю',k===2?mint:gold);
  }
  if(k===4||k===5){
    const chosen=group(6).filter(o=>paid(o,9)).sort((a,b)=>a.order_id==='1032'?1:b.order_id==='1032'?-1:Number(b.amount)-Number(a.amount));
    let s=ttl(12,'6 МАРТА   /   НА НАЧАЛО '+c+' МАРТА',rub(total(6,c))+' в отчёте');
    chosen.forEach((o,i)=>{
      const y=66+37*i,amt=Number(o.amount),w=amt/8030*168,off=!paid(o,c);
      const size=i<4?w:off?w*(1-p):w*p;
      s+=t(12,y+14,'№ '+o.order_id,13,i===4?gold:mut)+bar(76,y,w,18,base,4)+bar(76,y,size,18,i===4?gold:mint,4)+t(345,y+14,rub(off?0:amt),15,i===4?gold:ink,'end',650);
      if(off)s+=rule(77,y+9,76+w,y+9,gold,1,'4 4');
    });
    return s+footer('Вклад заказа № 1032',first?'Прибавляем 5 720 ₽ к 21 520 ₽':'Остались четыре покупки',first?mint:gold);
  }
  const both=k!==0;
  let s=ttl(12,'МАГАЗИН   /   ДЕНЬ ОФОРМЛЕНИЯ','Продажи за 6 марта');
  const bill=(x,d,y,fill)=>{
    let a=`<g transform="translate(${x},${y})">`+bar(0,0,157,166,base,12,`stroke="${line}"`);
    a+=t(12,23,'Срез на '+d+' марта',13,mut)+rule(12,34,145,34,line,1,'3 4')+t(12,68,rub(total(6,d)),25,ink,'start',700);
    a+=t(12,92,'Оплачено '+(d===9?'5':'4')+' из 8',14,fill);
    for(let i=0;i<8;i++)a+=bar(12+17*i,103,13,16,i<(d===9?5:4)?fill:'#314058',3);
    a+=rule(12,132,145,132,line,1,'3 4')+t(12,153,'№ 1032',12,mut)+t(145,153,d===9?'5 720 ₽':'0 ₽',14,fill,'end',650);
    return a+'</g>';
  };
  if(both)s+=bill(12,9,65,mint)+`<g opacity="${.17+.83*p}">${bill(191,10,65+(1-p)*18,gold)}</g>`;
  else s+=bill(101,9,65+(1-p)*15,mint);
  return s+footer(k===0?'Утреннее письмо':k===7?'Сверка завершена':'Разница между письмами',k===0?'К началу 9 марта известно об оплате':k===7?'№ 1032 отменён 9 марта в 07:04':'21 520 − 27 240 = −5 720 ₽',both?gold:mint);
}
const lab=box=>widget(box,'Из чего собралась сумма','Выберите день и срез. Нажмите на номер заказа, чтобы увидеть его историю. Записи после границы среза отмечены пустым кружком.',()=>({day:6,cut:9,id:1032}),(s,k,v)=>{
  s[k]=v;if(k==='day')s.id=v===6?1032:v===8?1068:1067;
},s=>{
  const list=group(s.day), items=list.filter(o=>paid(o,s.cut)),order=list.find(o=>+o.order_id===s.id);
  const receipts=list.map(o=>`<button type="button" aria-pressed="${s.id==o.order_id}" data-k="id" data-v="${o.order_id}"><span>№ ${o.order_id}</span><b>${rub(money(o,s.cut))}</b><small>${labels[o[key(s.cut)]]}</small></button>`).join('');
  const log=order.log.map(([d,time,st])=>`<div class="${d>=s.cut?'future':''}"><time>${d} марта · ${time}</time><span>${labels[st]}${d>=s.cut?' · позже':''}</span></div>`).join('');
  const msg=`За ${s.day} марта на начало ${s.cut} марта учтено ${items.length} из ${list.length}. Вклад № ${s.id} в сумму равен ${rub(money(order,s.cut))}.`;
  return [ctrl('day','Оформлены',dayOpts,s.day)+ctrl('cut','Срез на начало',cutOpts,s.cut)+row([stat('Сумма продаж',rub(total(s.day,s.cut))),stat('Оплачено',items.length+' из '+list.length)])+`<div class="bi-receipts">${receipts}</div><b>Заказ № ${s.id} · стоимость ${rub(+order.amount)}</b><div class="bi-log">${log}</div>`,msg];
});
const test=box=>widget(box,'Последняя секунда перед срезом','Измените время отмены № 1032 в учебном примере. Срез сделан в 00:00:00 10 марта. Проверьте сумму за 6 марта, когда время события точно совпало с границей.',()=>({sec:-1}),setState,s=>{
  const included=s.sec<0, amt=total(6,included?10:9);
  return [ctrl('sec','Время отмены',[[-1,'23:59:59'],[0,'00:00:00'],[1,'00:00:01']],s.sec)+row([stat('Дата отмены',s.sec<0?'9 марта':'10 марта'),stat('Продажи за 6 марта',rub(amt))])+result(included?'Уже отменён':'Ещё оплачен',included?'Покупку отменили за секунду до полуночи. Прежняя оплата больше не входит в итог.':'В историю попадают только события строго раньше полуночи. Последним известным статусом остаётся оплата.'),included?'Отмена учтена. В сумме четыре заказа.':'Отмена в этот срез не вошла. В сумме пять заказов.'];
});

window.PAGE={...content,questions,widgets:{lab,test},scene:{
  parts,steps,info:content.id.endsWith("1-1")?"Срезы":content.id.endsWith("1-2")?"Вклад дней":"Доли",aiNote:content.aiData,
  mount(root,api){
    root.classList.add('bi-sc');
    let prev='';
    return {render(k,p){
      const f=api.reduced()?1:1-Math.pow(1-Math.min(p*1.52,1),3);
      let token=k+'-'+Math.round(f*75);
      if(token===prev)return;
      prev=token;
      root.innerHTML=svg(scene(k,f),steps[k].title+'. '+steps[k].body.replace(/<\/?p>/g,''));
    }};
  }
}};
})();
