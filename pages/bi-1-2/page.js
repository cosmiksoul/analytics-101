(function() {
'use strict';
const orders=[{"order_id":"1032","day":"2026-03-06","amount":"5720","log":[[6,"18:34:10","created"],[6,"19:04:10","paid"],[9,"07:04:10","cancelled"]],"s09":"paid","s10":"cancelled","s12":"cancelled"},{"order_id":"1037","day":"2026-03-06","amount":"690","log":[[6,"12:38:46","created"],[6,"13:18:46","paid"],[6,"15:18:46","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1071","day":"2026-03-06","amount":"7480","log":[[6,"23:33:31","created"],[6,"23:56:31","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1153","day":"2026-03-06","amount":"8030","log":[[6,"15:43:18","created"],[6,"16:15:18","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1180","day":"2026-03-06","amount":"6900","log":[[6,"20:59:47","created"],[6,"21:27:47","paid"],[7,"08:27:47","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1181","day":"2026-03-06","amount":"2500","log":[[6,"18:44:11","created"],[6,"19:22:11","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1193","day":"2026-03-06","amount":"3510","log":[[6,"13:35:38","created"],[6,"13:54:38","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1197","day":"2026-03-06","amount":"4810","log":[[6,"12:53:46","created"],[6,"13:02:46","paid"],[8,"04:02:46","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1016","day":"2026-03-07","amount":"8460","log":[[7,"14:13:06","created"],[7,"14:35:06","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1067","day":"2026-03-07","amount":"3790","log":[[7,"13:52:21","created"],[7,"14:15:21","paid"],[8,"00:15:21","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1154","day":"2026-03-07","amount":"450","log":[[7,"14:24:46","created"],[7,"14:43:46","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1188","day":"2026-03-07","amount":"3340","log":[[7,"23:23:03","created"],[7,"23:41:03","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1202","day":"2026-03-07","amount":"4730","log":[[7,"21:14:40","created"],[7,"21:39:40","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1017","day":"2026-03-08","amount":"2860","log":[[8,"16:54:49","created"],[8,"16:57:49","paid"],[11,"14:57:49","cancelled"]],"s09":"paid","s10":"paid","s12":"cancelled"},{"order_id":"1068","day":"2026-03-08","amount":"4460","log":[[8,"23:38:59","created"],[9,"00:09:59","paid"]],"s09":"created","s10":"paid","s12":"paid"},{"order_id":"1082","day":"2026-03-08","amount":"2040","log":[[8,"10:25:42","created"],[8,"10:52:42","paid"]],"s09":"paid","s10":"paid","s12":"paid"}];
const content={"id":"bi-1-2","short":"BI 1.2","title":"Из чего сложилась разница","where":"модуль BI, глава 01 «Читаем утренний отчёт», урок 1.2","aiData":"16 заказов учебного магазина за 6–8 марта 2026 года. Срезы на начало 9, 10 и 12 марта. Учитываем заказы со статусом paid на дату среза по дню оформления.","code":{"demo":{"title":"Сумма трёх отклонений и разность двух итогов","badge":"Python 3.11","lang":"python","code":"import csv\n\nwith open(\"daily.csv\", encoding=\"utf-8\") as file:\n    rows = list(csv.DictReader(file))\nsales = {(r[\"cut\"], r[\"day\"]): int(r[\"sales\"]) for r in rows}\nassert len(sales) == len(rows)\ndays = sorted({r[\"day\"] for r in rows})\nold, new = \"09\", \"10\"\n\nchange = 0\nfor day in days:\n    diff = sales[new, day] - sales[old, day]\n    print(day, diff)\n    change += diff\n\ndef total(cut):\n    return sum(sales[cut, d] for d in days)\n\nprint(total(old), total(new), change)\nassert change == total(new) - total(old)","out":"2026-03-06 -5720\n2026-03-07 0\n2026-03-08 4460\n49120 47860 -1260"}},"glossary":{"t1":{"t":"База сравнения","en":"baseline","d":"Значение, относительно которого считаем изменение. Здесь это сумма в более ранней версии за тот же день оформления."},"t2":{"t":"Отклонение","en":"difference","d":"Новая сумма за вычетом базовой. Знак указывает направление изменения."},"t3":{"t":"Вклад","en":"contribution","d":"Часть общего изменения, которая приходится на выбранную группу. Для непересекающихся групп разности сумм можно сложить."},"t4":{"t":"Шкала","en":"scale","d":"Правило, по которому числам соответствуют положения отметок или размеры рисунка."},"t5":{"t":"Нулевая линия","en":"zero line","d":"Место на оси, соответствующее нулю. На графике изменений здесь встретятся значения без прибавки и без потери."}},"materials":[["orders.csv","16 заказов и их статусы на три даты"],["daily.csv","Дневные суммы и количество заказов на каждую дату"],["practice.md","Условие и словарь полей"],["solution.py","Проверка самостоятельной работы с пояснением"],["example.py","Расчёт из урока"],["bi-1-2-sales-changes.md","Текст урока в Markdown"]],"prompts":[["Проверить рисунок","Помогите проверить длину и знак каждой полосы, если я пришлю вам мой рисунок и таблицу. Начните со шкалы."],["Разобрать нулевую строку","Предложите мне пример с двумя заказами, где нулевой вклад дня скрывает изменения. Дайте мне самому посчитать итог."]]};
const steps=[{"title":"Почти одинаковые суммы","body":"<p>Сравниваем одни и&nbsp;те же заказы в&nbsp;двух утренних письмах. От&nbsp;49&nbsp;120&nbsp;₽ до&nbsp;47&nbsp;860&nbsp;₽ разница кажется небольшой.<\/p>","dur":3600},{"title":"Итог скрывает детали","body":"<p>Разность двух сумм равна −1&nbsp;260&nbsp;₽. Этого достаточно для&nbsp;заголовка, но&nbsp;пока непонятно, откуда она взялась.<\/p>","dur":3600},{"title":"Три даты оформления","body":"<p>Разложим каждую версию на&nbsp;три строки. За&nbsp;6&nbsp;марта сумма сократилась. У&nbsp;8&nbsp;марта картина обратная.<\/p>","dur":3600},{"title":"По одной паре на строку","body":"<p>Вычтем раннюю сумму из&nbsp;поздней. У&nbsp;7&nbsp;марта одинаковые значения, поэтому в&nbsp;этой строке получится ноль.<\/p>","dur":3600},{"title":"Слева от нуля","body":"<p>У&nbsp;заказов 6&nbsp;марта потеря 5&nbsp;720&nbsp;₽. Столько стоила отменённая покупка №&nbsp;1032.<\/p>","dur":3600},{"title":"Справа от нуля","body":"<p>За&nbsp;8&nbsp;марта поступила оплата №&nbsp;1068 на&nbsp;4&nbsp;460&nbsp;₽. Цена деления справа и&nbsp;слева одинаковая.<\/p>","dur":3600},{"title":"Сколько осталось","body":"<p>Прибавка покрыла часть потери. После сложения трёх изменений остаётся −1&nbsp;260&nbsp;₽.<\/p>","dur":3600},{"title":"Где искать объяснение","body":"<p>Суммы двух заказов дают ответ. По&nbsp;общему числу было бы трудно догадаться, что искать надо в&nbsp;двух разных днях.<\/p>","dur":3600}],parts=[{"n":"01","name":"Два итога","s":[0,1]},{"n":"02","name":"Разбивка","s":[2,3]},{"n":"03","name":"Отклонения","s":[4,5]},{"n":"04","name":"Вывод","s":[6,7]}];
const questions={
    q1: {"sec":"method","q":"С 9 по 10 марта продажи за 6 марта пересмотрели на −5 720 ₽, а общий итог за три дня — на −1 260 ₽. Как изменится итог, если сравнить только 7 и 8 марта?","opts":[["Уменьшится на 1 260 ₽"],["Вырастет на 4 460 ₽",1],["Уменьшится на 5 720 ₽"]],"why":"Из общей поправки вычитаем вклад 6 марта. Получаем −1 260 − (−5 720) = 4 460 ₽. За 7 марта сумма не изменилась, так что вся прибавка приходится на 8 марта."},
    q2: {"sec":"check","q":"Продажи за 7 марта совпали в обоих срезах. Зачем оставить дату и отметку «0» на графике отклонений?","opts":[["Чтобы не занизить сумму отклонений"],["Чтобы указать на отсутствие продаж"],["Чтобы отличить ноль от пропуска",1]],"why":"Ноль означает, что день сравнили и сумма осталась прежней. Если убрать строку, читатель может решить, что за этот день нет данных."},
    q3: {"sec":"check","q":"Полосы отклонений начинаются в нуле, масштаб общий. Какая из них длиннее?","opts":[["−5 720 ₽",1],["+4 460 ₽"],["Длины равны"]],"why":"Сравниваем модули. Знак определяет сторону. Одинаковая длина дала бы ошибочное впечатление взаимной компенсации."},
    q4: {"sec":"check","q":"Зачем указывать и срез, и день оформления?","opts":[["Отделяет оплаты от отмен"],["Позволяет сопоставить один день в двух срезах",1],["Задаёт порядок дней по величине отклонения"]],"why":"Первый элемент выбирает срез, второй — день оформления. В обеих частях выражения day одинаков, меняется только версия отчёта.","lang":"python","code":"sales[new, day] - sales[old, day]"},
    q5: {"sec":"check","q":"В каком случае сумма изменений по категориям может разойтись с общим изменением продаж?","opts":[["Категории отсортировали по размеру вклада"],["У двух категорий одинаковые поправки"],["Поправку по чеку отнесли к двум категориям",1]],"why":"Если всю поправку записать в каждую из двух категорий, она попадёт в сумму дважды. Равные поправки по разным чекам можно складывать."}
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

const interval=[[9,10],[10,12],[9,12]];
const periods=interval.map(([a,b],i)=>[i,a+' → '+b+' марта']);
const dataRows=(ds,pair)=>ds.map(d=>[d,total(d,pair[0]),total(d,pair[1])]);
function amounts(rs,pair,f=1){
  let s=t(9,18,'День',13,mut);
  pair.forEach((v,i)=>{const x=89+126*i;s+=bar(x,7,13,13,i?lilac:mint,3)+t(x+19,18,'на '+v+' марта',13,ink)});
  const dx=146/30000;
  rs.forEach(([d,a,b],i)=>{
    const y=38+i*61;
    s+=t(9,y+20,d+' мар.',14,ink);
    for(let n=0;n<2;n++){
      const v=n?b:a;
      s+=t(85,y+12+n*19,String(pair[n]),12,mut,'end')+bar(94,y+n*19,v*dx*f,14,n?lilac:mint,3)+t(346,y+12+n*19,rub(v),14,n?lilac:mint,'end',600);
    }
  });
  return s+rule(94,30,94,34+61*rs.length-13,mut);
}
function diffChart(rs,f=1,wrong=false,showTotal=false){
  const ds=rs.map(([d,a,b])=>[d+' марта',b-a]);
  if(showTotal)ds.push(['Всего',sum(ds.map(a=>a[1]))]);
  const max=Math.max(1000,...ds.map(o=>Math.abs(o[1]))), origin=203;
  const z=showTotal?47:56;
  let s=t(81,15,'Убыль',13,gold)+t(origin,15,'0',13,mut,'middle')+t(340,15,'Прибавка',13,mint,'end')+rule(origin,24,origin,22+z*ds.length,line,1.3);
  ds.forEach(([label,v],i)=>{
    const y=42+i*z, w=v?(wrong?129:129*Math.abs(v)/max)*f:0;
    const clr=v<0?gold:v>0?mint:mut;
    if(label==='Всего')s+=rule(6,y-19,348,y-19,line,1,'4 4');
    s+=t(8,y+7,label,14,ink,'start',label==='Всего'?700:500);
    s+=v?bar(v<0?origin-w:origin,y-8,w,13,clr,3):dot(origin,y-1,4,mut);
    s+=t(origin+(v<0?-5:5),y+22,sign(v)+' ₽',14,clr,v<0?'end':'start',650);
  });
  return s;
}
function scene(k,p){
  const rs=dataRows(dates,interval[0]);
  if(k<=1){
    let s=ttl(10,'ОФОРМЛЕНЫ 6–8 МАРТА','Две суммы за три дня');
    [49120,47860].forEach((a,i)=>{
      const y=88+i*85;
      s+=t(10,y,(i?10:9)+' марта',16,mut)+t(346,y,rub(a),21,i?lilac:mint,'end',600)+bar(10,y+13,336,24,base,5)+bar(10,y+13,336*a/50000*p,24,i?lilac:mint,5);
    });
    return s+footer('Разница за три дня',k?'47 860 − 49 120 = −1 260 ₽':'Новая сумма немного меньше',gold);
  }
  if(k<=3)return t(9,23,'Заказы по дню оформления',19,ink,'start',650)+`<g transform="translate(0 39)">${amounts(rs,interval[0],p)}</g>`+footer(k===2?'За 6 марта больше всего продаж':'За 7 марта суммы совпадают',k===2?'У 8 марта сумма выросла':'16 980 − 16 980 = 0 ₽');
  const use=k===4?rs.slice(0,2):rs;
  const label=k===4?'Отмена № 1032':k===5?'Оплата № 1068':k===6?'Сумма трёх разностей':'Отчёт за 6–8 марта';
  return t(10,22,'Изменения с 9 по 10 марта',19,ink,'start',650)+`<g transform="translate(0 39)">${diffChart(use,p,false,k>=6)}</g>`+footer(label,['−5 720 ₽ за 6 марта','+4 460 ₽ за 8 марта','−5 720 + 0 + 4 460 = −1 260 ₽','Две покупки объясняют −1 260 ₽'][k-4],k===5?mint:gold);
}
const lab=box=>widget(box,'Суммы и отклонения','Выберите, что сравнить. Нажмите на дату оформления, чтобы убрать её из расчёта или вернуть. Обе версии всегда содержат один и тот же набор дней.',()=>({pair:0,days:[6,7,8],mode:0}),multi,s=>{
  const pair=interval[s.pair],rs=dataRows(s.days,pair);
  const a=sum(rs.map(r=>r[1])),b=sum(rs.map(r=>r[2]));
  const controls=ctrl('pair','Версии',periods,s.pair)+ctrl('days','Оформлены',dayOpts,s.days)+ctrl('mode','Длина полосы',[[0,'Сумма'],[1,'Изменение']],s.mode);
  if(!rs.length)return [controls+'<div class="bi-zero">Выберите хотя бы один день.</div>','Дни не выбраны. Сравнение не рассчитано.'];
  const label=rs.map(([d,x,y])=>s.mode?d+' марта '+sign(y-x)+' ₽':d+' марта '+rub(x)+' и '+rub(y)).join('. ');
  const graphic=svg(s.mode?diffChart(rs):amounts(rs,pair),label,(s.mode?56:61)*rs.length+39);
  const changed=orders.filter(o=>s.days.includes(dayOf(o))&&paid(o,pair[0])!==paid(o,pair[1])).map(o=>'№ '+o.order_id+' ('+dayOf(o)+' марта) '+sign(money(o,pair[1])-money(o,pair[0]))+' ₽');
  const detail='<details class="bi-diff"><summary>Какие заказы изменили итог</summary><p>'+(changed.join('<br>')||'У выбранных заказов статусы остались прежними.')+'</p></details>';
  return [controls+`<div class="bi-graphic">${graphic}</div>`+row([stat('На '+pair[0]+' марта',rub(a)),stat('На '+pair[1]+' марта',rub(b)),stat('Разница',sign(b-a)+' ₽')])+detail,'Дни оформления в марте — '+s.days.join(', ')+'. Изменение по выбранным дням равно '+sign(b-a)+' ₽.'];
});
const test=box=>widget(box,'Что меняет масштаб','Сравните потери и прибавки. Сначала обе полосы растянуты до края. Исправьте шкалу и проверьте, как изменилась длина.',()=>({mode:0}),setState,s=>{
  const rs=dataRows([6,8],interval[0]);
  return [ctrl('mode','Как задать пределы',[[0,'Каждой стороне свой'],[1,'Общая шкала']],s.mode)+`<div class="bi-graphic">${svg(diffChart(rs,1,!s.mode),'За 6 марта −5 720 ₽, за 8 марта +4 460 ₽. '+(s.mode?'Общий масштаб':'Искажённый масштаб'),155)}</div>`+
  result(s.mode?'У каждой тысячи одинаковая длина':'Такой рисунок вводит в заблуждение',s.mode?'Отношение длин равно 5 720 / 4 460 ≈ 1,28. Оба значения отложены от нуля по единому правилу.':'Слева вся полоса означает 5 720 ₽, справа — только 4 460 ₽. Если прикрыть подписи, суммы покажутся равными.'),s.mode?'Потеря больше прибавки на 1 260 ₽.':'Подписи верны, длины обманывают. Данные не менялись.'];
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
