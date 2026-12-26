(function() {
'use strict';
const orders=[{"order_id":"1032","day":"2026-03-06","amount":"5720","log":[[6,"18:34:10","created"],[6,"19:04:10","paid"],[9,"07:04:10","cancelled"]],"s09":"paid","s10":"cancelled","s12":"cancelled"},{"order_id":"1037","day":"2026-03-06","amount":"690","log":[[6,"12:38:46","created"],[6,"13:18:46","paid"],[6,"15:18:46","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1071","day":"2026-03-06","amount":"7480","log":[[6,"23:33:31","created"],[6,"23:56:31","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1153","day":"2026-03-06","amount":"8030","log":[[6,"15:43:18","created"],[6,"16:15:18","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1180","day":"2026-03-06","amount":"6900","log":[[6,"20:59:47","created"],[6,"21:27:47","paid"],[7,"08:27:47","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1181","day":"2026-03-06","amount":"2500","log":[[6,"18:44:11","created"],[6,"19:22:11","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1193","day":"2026-03-06","amount":"3510","log":[[6,"13:35:38","created"],[6,"13:54:38","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1197","day":"2026-03-06","amount":"4810","log":[[6,"12:53:46","created"],[6,"13:02:46","paid"],[8,"04:02:46","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1016","day":"2026-03-07","amount":"8460","log":[[7,"14:13:06","created"],[7,"14:35:06","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1067","day":"2026-03-07","amount":"3790","log":[[7,"13:52:21","created"],[7,"14:15:21","paid"],[8,"00:15:21","cancelled"]],"s09":"cancelled","s10":"cancelled","s12":"cancelled"},{"order_id":"1154","day":"2026-03-07","amount":"450","log":[[7,"14:24:46","created"],[7,"14:43:46","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1188","day":"2026-03-07","amount":"3340","log":[[7,"23:23:03","created"],[7,"23:41:03","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1202","day":"2026-03-07","amount":"4730","log":[[7,"21:14:40","created"],[7,"21:39:40","paid"]],"s09":"paid","s10":"paid","s12":"paid"},{"order_id":"1017","day":"2026-03-08","amount":"2860","log":[[8,"16:54:49","created"],[8,"16:57:49","paid"],[11,"14:57:49","cancelled"]],"s09":"paid","s10":"paid","s12":"cancelled"},{"order_id":"1068","day":"2026-03-08","amount":"4460","log":[[8,"23:38:59","created"],[9,"00:09:59","paid"]],"s09":"created","s10":"paid","s12":"paid"},{"order_id":"1082","day":"2026-03-08","amount":"2040","log":[[8,"10:25:42","created"],[8,"10:52:42","paid"]],"s09":"paid","s10":"paid","s12":"paid"}];
const content={"id":"bi-1-3","short":"BI 1.3","title":"Как посчитать долю в итоговой строке","where":"модуль BI, глава 01 «Читаем утренний отчёт», урок 1.3","aiData":"16 заказов учебного магазина за 6–8 марта 2026 года. Срезы на начало 9, 10 и 12 марта. Учитываем заказы со статусом paid на дату среза по дню оформления.","code":{"demo":{"title":"Сколько весит один день","badge":"Python 3.11","lang":"python","code":"import csv\n\nwith open(\"daily.csv\", encoding=\"utf-8\") as file:\n    rows = [r for r in csv.DictReader(file) if r[\"cut\"] == \"10\"]\ncounts = [(int(r[\"paid\"]), int(r[\"orders\"])) for r in rows]\npaid = sum(p for p, n in counts)\norders = sum(n for p, n in counts)\nshares = [p / n for p, n in counts if n > 0]\n\nif orders:\n    print(paid, orders)\n    print(f\"По заказам {paid / orders:.2%}\")\n    print(f\"По дням {sum(shares) / len(shares):.2%}\")\nelse:\n    print(\"Нет заказов\")","out":"11 16\nПо заказам 68.75%\nПо дням 76.67%"}},"glossary":{"t1":{"t":"Доля","en":"proportion","d":"Часть выбранной совокупности, которая удовлетворяет условию. Выражается числом от нуля до единицы или в процентах."},"t2":{"t":"Знаменатель","en":"denominator","d":"Число под чертой дроби. В этом примере оно задаёт, из скольких заказов выбирают оплаченные."},"t3":{"t":"Вес","en":"weight","d":"Число, от которого зависит вклад наблюдения или группы в общее среднее."},"t4":{"t":"Взвешенное среднее","en":"weighted mean","d":"Сумма произведений значений на их веса, делённая на сумму весов."},"t5":{"t":"Процентный пункт","en":"percentage point","d":"Единица разности двух процентов. Изменение с 40% до 45% составляет пять процентных пунктов."},"t6":{"t":"Мера","en":"measure","d":"Правило вычисления показателя для выбранного набора записей. При смене условий отбора результат вычисляют заново."}},"materials":[["orders.csv","16 заказов и их статусы на три даты"],["daily.csv","Дневные суммы и количество заказов на каждую дату"],["practice.md","Условие и словарь полей"],["solution.py","Проверка самостоятельной работы с пояснением"],["example.py","Расчёт из урока"],["bi-1-3-paid-share.md","Текст урока в Markdown"]],"prompts":[["Сравнить два способа","Предложите две группы разного размера. Попросите меня сначала выбрать способ расчёта для случайного заказа, а затем для случайной группы."],["Проверить итог","Проверьте, какие дни я включил в знаменатель. Попросите меня объяснить, чем ноль оплат отличается от отсутствия заказов."]]};
const steps=[{"title":"Проверим все карточки","body":"<p>На&nbsp;начало 9&nbsp;марта у&nbsp;восьми заказов первого дня пять оплат. Затем идут четыре из&nbsp;пяти и&nbsp;две из&nbsp;трёх.<\/p>","dur":3600},{"title":"Два статуса сменились","body":"<p>К&nbsp;10&nbsp;марта среди заказов 6&nbsp;марта стало одной оплатой меньше, среди заказов 8&nbsp;марта&nbsp;— одной больше. Всего по-прежнему одиннадцать.<\/p>","dur":3600},{"title":"Три одинаковые полосы","body":"<p>Выберем сначала день. Каждый из&nbsp;трёх может выпасть с&nbsp;одинаковой вероятностью. Сравним доли внутри дней.<\/p>","dur":3600},{"title":"Голос каждого дня","body":"<p>Сложим 50%, 80% и&nbsp;100%, затем разделим на&nbsp;три. Средняя дневная доля равна 76,67% с&nbsp;округлением.<\/p>","dur":3600},{"title":"Теперь равны заказы","body":"<p>Выложим все карточки в&nbsp;две строки по&nbsp;восемь штук. У&nbsp;каждой покупки одинаковый шанс попасть в&nbsp;выборку.<\/p>","dur":3600},{"title":"Одиннадцать из шестнадцати","body":"<p>Сложим четыре, четыре и&nbsp;три оплаты. При&nbsp;делении на&nbsp;общее число заказов получим 68,75%.<\/p>","dur":3600},{"title":"Два вопроса","body":"<p>Для&nbsp;случайного дня и&nbsp;для&nbsp;случайного заказа получились разные ответы. Дело в&nbsp;том, какую единицу выбираем первой.<\/p>","dur":3600},{"title":"Подпись меняет смысл","body":"<p>На&nbsp;карточке управляющего укажем долю оплаченных заказов вместе с&nbsp;числителем и&nbsp;знаменателем.<\/p>","dur":3600}],parts=[{"n":"01","name":"Два утра","s":[0,1]},{"n":"02","name":"Вес дня","s":[2,3]},{"n":"03","name":"Вес заказа","s":[4,5]},{"n":"04","name":"Прочтение","s":[6,7]}];
const questions={
    q1: {"sec":"method","q":"Случайно выбираем один из 16 заказов с равными шансами для каждого. Какой день вероятнее всего попадёт в проверку?","opts":[["8 марта, там оплачены все заказы"],["6 марта, там восемь заказов",1],["У каждого из трёх дней равные шансы"]],"why":"У половины карточек дата 6 марта. Оплата не влияет на отбор из всех заказов. Равный шанс у дней был бы при другой процедуре."},
    q2: {"sec":"check","q":"В отчёте на 10 марта рядом стоят 76,67% и 68,75%. Как получили 76,67%?","opts":[["Взяли среднее трёх дневных долей",1],["Поделили число оплат на 16"],["Сравнили суммы в рублях"]],"why":"Каждому дню дан одинаковый вес. По заказам вышло 68,75%. Для доли в рублях понадобились бы суммы покупок."},
    q3: {"sec":"check","q":"В каждый из двух дней оформили по десять заказов. Как средняя дневная доля оплат соотносится с долей оплат за оба дня без округления?","opts":[["Средняя по дням выше"],["Доля за оба дня выше"],["Доли совпадают",1]],"why":"Если число заказов в обоих днях одно и то же и оно положительно, веса равны. Ни один способ не даёт перевеса."},
    q4: {"sec":"check","q":"В каждой паре p обозначает число оплат, n — число заказов. Какие дни пропустит код?","opts":[["Дни без единой оплаты"],["Дни без заказов",1],["Дни с одной покупкой"]],"why":"При n = 0 делить нельзя. Если заказы есть, день участвует в расчёте даже при нуле оплат.","lang":"python","code":"shares = [p / n for p, n in counts if n > 0]"},
    q5: {"sec":"check","q":"Доля оплат выросла с 50% до 51%. На сколько процентных пунктов она выросла?","opts":[["1",1],["2"],["51"]],"why":"Вычитаем 50 из 51. Относительный рост равен 2%, а 51% — новое значение."}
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

const counts=(d,c)=>{const a=group(d);return [d,a.filter(o=>paid(o,c)).length,a.length]};
const maths=a=>{
  const n=sum(a.map(v=>v[2])), m=sum(a.map(v=>v[1]));
  return {n,m,individual:m/n,daily:sum(a.map(([_,x,y])=>x/y))/a.length};
};
function coin(x,y,yes,r=11,highlight=false){
  return dot(x,y,r,yes?mint:base,`stroke="${highlight?gold:yes?mint:'#60748b'}" stroke-width="${highlight?2.5:1.2}"`)
    +(yes?`<path d="M ${x-r*.45} ${y} l ${r*.30} ${r*.32} l ${r*.6} ${-r*.67}" stroke="#0a362e" stroke-width="2.1" fill="none" stroke-linecap="round"/>`:'');
}
function scene(k,p){
  const rs=dates.map(d=>counts(d,k===0?9:10));
  let s=ttl(11,k<2?'ОФОРМЛЕНЫ 6–8 МАРТА':k<4?'СНАЧАЛА ВЫБИРАЕМ ДЕНЬ':k<6?'ВЫБИРАЕМ ИЗ ВСЕХ ЗАКАЗОВ':'ДВА СПОСОБА ПОДСЧЁТА',
    ['Оплаты на начало 9 марта','Оплаты на начало 10 марта','По одной полосе на день','Сколько весит каждый день','В одном ряду до 8 заказов','У каждой покупки один голос','День или заказ?','Что укажем в отчёте'][k]);
  if(k<4){
    rs.forEach(([d,m,n],i)=>{
      const y=87+62*i;
      s+=t(10,y+5,d+' мар.',14,mut);
      if(k<2){
        for(let l=0;l<n;l++){
          const change=k===1&&((i===0&&l===4)||(i===2&&l===2));
          s+=coin(84+l*28,y,change&&p<.42?l>=m:l<m,10.5,change);
        }
        s+=t(348,y+5,m+' / '+n,15,ink,'end',650);
      }else{
        s+=bar(72,y-11,192,22,'#27354c',5)+bar(72,y-11,192*m/n*p,22,mint,5)+t(347,y+5,pct(m/n),15,ink,'end',650);
        for(let d=1;d<n;d++)s+=rule(72+d*192/n,y-11,72+d*192/n,y+11,base,1.3);
      }
    });
    return s+footer(k<2?'Оплаченные заказы отмечены галочкой':'Три дня с одинаковым весом',k<2?'11 из 16 заказов':k===2?'50%, 80% и 100%':'(50% + 80% + 100%) / 3 ≈ 76,67%');
  }
  if(k<6){
    let idx=0;
    rs.forEach(([d,m,n])=>{
      for(let l=0;l<n;l++,idx++){
        const x=33+42*(idx%8),y=100+52*Math.floor(idx/8);
        s+=coin(x,y,l<m,14);
        if(k===4)s+=t(x,y+27,d+'',11,mut,'middle');
      }
    });
    s+=bar(14,202,332,20,'#25354b',5)+bar(14,202,332*11/16*p,20,mint,5);
    for(let i=1;i<16;i++)s+=rule(14+i*332/16,202,14+i*332/16,222,base);
    return s+footer(k===4?'Цифра под заказом — день оформления':'Доля оплаченных заказов','11 / 16 = 68,75%');
  }
  const a=maths(rs);
  [a.daily,a.individual].forEach((value,i)=>{
    const y=93+i*84,col=i?mint:lilac;
    s+=t(12,y,i?'По заказам':'По дням',16,ink)+t(347,y,pct(value),23,col,'end',650)+bar(12,y+13,336,19,base,5)+bar(12,y+13,336*value*p,19,col,5)+t(12,y+50,i?'11 оплат среди 16 заказов':'Все три дня равноправны',13,mut);
  });
  return s+footer(k===6?'Вес одного заказа зависит от процедуры':'На начало 10 марта',k===6?'Решите, кого выбираем первым':'Оплачено 11 из 16 заказов · 68,75%');
}
function drawFractions(rs,daily){
  return `<div class="bi-frame">${rs.map(([d,m,n])=>{
    const tokens=Array.from({length:n},(_,i)=>`<i aria-hidden="true" class="${i<m?'on':''}">${i<m?'✓':''}</i>`).join('');
    const content=daily?`<div class="bi-share"><i style="width:${100*m/n}%"></i></div>`:`<div class="bi-dots">${tokens}</div>`;
    return `<div class="bi-portion" aria-label="${d} марта, оплачено ${m} из ${n}"><span>${d} марта</span>${content}<span>${daily?pct(m/n):m+' из '+n}</span></div>`;
  }).join('')}</div>`;
}
const lab=box=>widget(box,'Случайный заказ или случайный день','Меняйте срез и дни оформления. Переключите способ выбора. Сравните доли и найдите момент, когда оба способа дадут одинаковый ответ.',()=>({cut:10,days:[6,7,8],mode:0}),multi,s=>{
  const rs=s.days.map(d=>counts(d,s.cut));
  const controls=ctrl('cut','Срез на начало',cutOpts,s.cut)+ctrl('days','Оформлены',dayOpts,s.days)+ctrl('mode','Что выберем первым',[[0,'Заказ'],[1,'День']],s.mode);
  if(!rs.length)return [controls+result('Нет заказов','Верните хотя бы одну дату.'),'Знаменатель равен нулю. Доля не определена.'];
  const a=maths(rs);
  const formula=s.mode?'('+rs.map(([d,m,n])=>m+'/'+n).join(' + ')+') / '+rs.length:a.m+' / '+a.n;
  return [controls+drawFractions(rs,s.mode)+row([stat('По заказам',pct(a.individual),a.m+' из '+a.n),stat('По дням',pct(a.daily),'Учтено дней — '+rs.length)]),
  formula+' ≈ '+pct(s.mode?a.daily:a.individual)+'. '+(s.mode?'Равный вес у каждого выбранного дня.':'У каждого заказа один голос.')];
});
const test=box=>widget(box,'Одна дополнительная отмена','На начало 10 марта оплачены 11 заказов. В учебной копии отмените одну из этих покупок. Сделайте это сначала в большом, затем в маленьком дне.',()=>({cancel:0}),setState,s=>{
  const original=dates.map(d=>counts(d,10));
  const rs=original.map(([d,m,n])=>[d,m-(d===s.cancel?1:0),n]);
  const a=maths(rs),b=maths(original);
  const delta=(x,y)=>(100*(x-y)).toFixed(2).replace('-', '−').replace('.',',')+' п. п.';
  return [ctrl('cancel','Отменить заказ',[[0,'Без отмены'],[6,'6 марта'],[8,'8 марта']],s.cancel)+drawFractions(rs,0)+row([stat('По заказам',pct(a.individual),delta(a.individual,b.individual)),stat('По дням',pct(a.daily),delta(a.daily,b.daily))]),!s.cancel?'Пока срез совпадает с исходным.':`Оплачено ${a.m} из 16. Одна отмена изменила дневную долю на ${s.cancel===6?'12,5':'33,33'} п. п. Среднее по дням уменьшилось на ${delta(b.daily,a.daily)}`];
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
