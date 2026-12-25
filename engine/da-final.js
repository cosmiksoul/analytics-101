/* Три расчёта одного магазина. Графика рисуется по данным задания. */
window.DAFinal = (() => {
  'use strict';
  const num = n => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
  const sign = n => (n > 0 ? '+' : '') + num(n);
  const a = '#4ad7c3', b = '#ffbd76', red = '#ff8791', ink = '#edf4ff', dim = '#a6b5cd';
  const text = (x,y,s,color=ink,size=17,align='start') =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" fill="${color}">${s}</text>`;
  const line = (x,y,u,v,c,w=2) => `<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const box = (x,y,w,h,c,r=5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const svg = (s,label) => `<svg role="img" aria-label="${label}" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
  const incident = [
    ['5330',1,'Оплата',1000],['5330',1,'Оплата',1000],
    ['5331',1,'Оплата',2000],['5331',2,'Возврат',2000],['5332',1,'Отмена',1000]
  ];
  function audit(k) {
    const hide = [false,k>=3,k>=5,k>=6,k>=6], hot = [[0,1,2],[0,1,2,3,4],[0,1],[0],[2,3],[3],[0],[0]][k];
    let s = text(9,22,'Журнал','white',20) + text(388,22,'Версия  /  сумма, ₽',dim,16,'end');
    incident.forEach(([id,v,name,sum],i) => {
      const y = 44+i*39, c = hide[i]?dim:hot.includes(i)?(i===3?red:a):dim;
      s += '<g opacity="'+(hide[i] ? .42 : 1)+'">'+box(8,y-8,312,34,hot.includes(i)?'#173340':'#182232')
        +text(18,y+15,id,c)+text(82,y+15,name,c)+text(197,y+15,'v'+v,c)+text(308,y+15,num(sum),c,18,'end')
        +(hide[i]?line(12,y+9,316,y+9,red):'')+'</g>';
    });
    for (const [i,c,t] of [[0,k>=2?a:dim,'='],[2,k>=4?b:dim,'→']]) {
      const y = 53+i*39;
      s+=line(326,y,345,y,c)+line(345,y,345,y+39,c)+line(326,y+39,345,y+39,c)+text(357,y+27,t,c,26);
    }
    const label=['172 оплаты ≠ 170 покупок','Ещё 169 обычных покупок','Две копии одной версии','171 оплата · 222 000 ₽',
      'У № 5331 две версии','Вторая версия отменила оплату','Остаётся только № 5330','170 заказов · 220 000 ₽'][k];
    return s+line(8,252,390,252,'#35445d')+text(10,289,label,k===4?b:a,20);
  }
  function mixPicture(k) {
    if (k===0 || k===1 || k===7) {
      const values = k===0 ? [[40,120],[120,50]] : [[40,240],[120,100]];
      let s=text(10,24,k===0?'Покупки':'Выручка, тыс. ₽',ink,20);
      for(const [i,[x,y]] of values.entries()) {
        const top=70+i*105, scale=k===0?2:1.28;
        s+=text(10,top,(i+1)+'-я неделя',dim)+text(389,top,num(x+y),ink,22,'end')
          +box(10,top+14,x*scale,35,a,2)+box(10+x*scale,top+14,y*scale,35,b,2)
          +text(10,top+73,'Новые · '+x,a,16)+text(389,top+73,'Вернулись · '+y,b,16,'end');
      }
      return s+text(10,305,['На 10 заказов больше','На 60 тыс. ₽ меньше'][k] || 'Изменение · +80 − 140 = −60',k===0?a:b,20);
    }
    const share=(k===2||k===6) ? .4 : .8;
    const current=k===0||k===2||k===4?0:1;
    const returning=(1-share)*(current?500:400), fresh=share*(current?150:100);
    let s=text(8,21,'Новые',a)+text(388,21,'Вернувшиеся',b,17,'end');
    for(let i=0;i<100;i++) {
      const x=17+(i%20)*19.2, y=41+Math.floor(i/20)*17;
      s+=dot(x,y,6,i<share*100?a:b);
    }
    s+=text(8,140,num(share*1000)+' человек',a)+text(389,140,num((1-share)*1000)+' человек',b,17,'end');
    if (k===2 || k===3) {
      const label=k===2?'Цена набора':'Доли посетителей';
      return s+line(8,162,389,162,'#334454')+text(8,198,label,dim)
        +text(8,246,k===2?'1 000 ₽':'80%',a,30)+text(387,246,k===2?'2 000 ₽':'20%',b,30,'end')
        +text(8,304,(k===2?'Первая':'Вторая')+' неделя · точка = 10 человек',dim,16);
    }
    s+=text(8,182,'Выручка, тыс. ₽',dim)+text(388,182,num(returning+fresh),ink,24,'end');
    s+=box(8,200,384,43,'#202d42')+box(8,200,fresh,43,a,2)+box(8+fresh,200,returning,43,b,2);
    s+=text(8,267,num(fresh)+' тыс. ₽',a,18)+text(388,267,num(returning)+' тыс. ₽',b,18,'end');
    const caption = k===4||k===6?'Условный расчёт':current?'Вторая неделя':'Первая неделя';
    return s+text(8,308,caption+' · точка = 10 человек',dim,16);
  }
  function interval(price) {
    const unit = 250-price, delta = unit*.15-25;
    const se = Math.sqrt((250**2*.1*.9 + unit**2*.15*.85)/1999);
    return {delta, low:delta-1.96*se, high:delta+1.96*se};
  }
  const pos = n => 204 + n*15;
  function decision(k) {
    const cost=k===6?50:80, result=interval(cost);
    if(k===0 || k===1) {
      let s=text(200,24,'4 000 новых посетителей',ink,20,'middle')+dot(200,55,7,ink);
      for(let i=0;i<2;i++) {
        const x=100+200*i, c=i?b:a;
        s+=line(200,63,x,104,c)+dot(x,105,6,c)+text(x,143,i?'B':'A',c,28,'middle')
          +text(x,174,k===0?(i?'За счёт магазина':'Обычная цена'):'2 000 человек',ink,17,'middle');
        if(k===1) {
          for(let j=0;j<20;j++)s+=dot(x-56+(j%5)*28,201+19*Math.floor(j/5),6,c);
        } else s+=text(x,232,i?'−80 ₽':'0 ₽',c,27,'middle');
      }
      return s+text(200,304,k===1?'Одна точка = 100 человек':'Расход на акцию за заказ',dim,17,'middle');
    }
    let s = text(8,20,'Выкупили из 100',dim)+text(391,20,'₽ на участника',dim,16,'end');
    for (let i=0;i<2;i++) {
      if (i===1 && k===2) break;
      const c=i?b:a,y=48+i*73;
      s+=text(8,y+18,i?'B':'A',c,23);
      for(let j=0;j<100;j++) s+=dot(42+(j%25)*8.6,y+Math.floor(j/25)*10,3.3,j<(i?15:10)?c:'#344057');
      s+=text(386,y+24,num(i?25+result.delta:25)+' ₽',c,25,'end');
    }
    if(k===2 || k===3) return s+line(8,184,390,184,'#46536b')
      +text(8,222,k===2?'200 × 250 ₽':'300 × (250 − 80) ₽',k===2?a:b,22)
      +text(8,262,k===2?'50 000 ₽ на группу A':'51 000 ₽ на группу B',ink,22)
      +text(8,305,'Делим на 2 000 участников',dim);
    const {delta,low,high}=result;
    s+=text(8,199,'Разница B − A',ink,18)+text(389,199,sign(delta)+' ₽',ink,20,'end')
      +line(9,241,390,241,'#46536b')+line(204,214,204,257,ink);
    for(const n of [-10,-5,0,5,10])s+=text(pos(n),274,sign(n),dim,15,'middle');
    if(k>=5)s+=line(pos(low),241,pos(high),241,a,5)+line(pos(low),230,pos(low),252,a)+line(pos(high),230,pos(high),252,a);
    if(k>=4)s+=dot(pos(delta),241,8,b);
    return s+text(8,310,k===7?'80 ₽ · запуск отложен':k>=5?'Интервал от '+sign(low)+' до '+sign(high)+' ₽':'Тариф '+cost+' ₽ за заказ B',a,19);
  }
  function scene(n,root) {
    let last=-1;
    return {render(k) {
      if(k===last)return;
      last=k;
      const draw=[audit,mixPicture,decision][n-1];
      root.innerHTML=svg(draw(k),window.PAGE.scene.steps[k].title);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        root.firstElementChild.animate([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280});
    }};
  }

  function lab(box,title,hint,controls,render) {
    box.classList.add('df-lab');
    box.innerHTML=`<div class="block-hd"><span class="t">${title} <i>интерактив</i></span>
      <button type="button" class="btn ghost small">Сбросить</button></div>
      <form><p class="hint">${hint}</p>${controls}<div class="df-result" aria-live="polite"></div></form>`;
    const form=box.querySelector('form'), result=box.querySelector('.df-result');
    const update=()=>render(form,result);
    form.onsubmit=e=>e.preventDefault();
    box.querySelector('.block-hd button').onclick=()=>{form.reset();update();};
    form.addEventListener('input',update);update();
    return {describe:()=>title+'. '+result.textContent.replace(/\s+/g,' ').slice(0,320)};
  }
  const radio=(name,labels)=>'<div class="df-options">'+labels.map((v,i)=>
    `<label><input type="radio" name="${name}" value="${i}" ${i?'':'checked'}>${v}</label>`).join('')+'</div>';
  const range=(name,label,min,max,value,step)=>`<label class="df-range">${label} <output for="df-${name}"></output>
    <input id="df-${name}" name="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  const metric=(n,s)=>'<div class="df-metric"><strong>'+n+'</strong><span>'+s+'</span></div>';
  function bars(rows,max) {
    return rows.map(([name,value,c])=>`<div class="df-bar"><span>${name}</span><b>${num(value)} ₽</b>
      <i><i style="width:${100*value/max}%;background:var(--${c})"></i></i></div>`).join('');
  }
  function journal(box) {
    return lab(box,'Пять спорных строк','Выберите правило. Затем найдите в журнале все строки, попавшие в итог.',
      radio('rule',['Все оплаты','Сначала оплаты, потом по одному номеру','Сначала последняя версия, потом оплаты']),
      (form,out)=>{
        const mode=+form.elements.rule.value;
        const picks=[[0,1,2],[0,2],[0]][mode];
        const sum=219000+picks.reduce((v,i)=>v+incident[i][3],0);
        out.innerHTML=incident.map(([id,v,status,value],i)=>`<div class="df-row ${picks.includes(i)?'in':''}"><span>${picks.includes(i)?'✓':'−'} № ${id} · v${v}</span><span>${status}</span><span>${num(value)} ₽</span></div>`).join('')
          +metric(num(sum)+' ₽','В расчёте строк — '+(169+picks.length)+', включая 169 обычных покупок')
          +['Повтор № 5330 и возврат № 5331 завышают итог на 3 000 ₽.','У № 5331 потеряна вторая версия. Лишние 2 000 ₽ остались в отчёте.','В спорной пятёрке учитываем только одну копию оплаты № 5330.'][mode];
      });
  }
  function keys(box) {
    return lab(box,'Две записи под одним номером','Первая запись всегда одна и та же. Меняйте поля второй и проверяйте, можно ли завершить расчёт.',
      radio('variant',['Повтор','Другая сумма','Новая версия']), (form,out)=>{
        const mode=+form.elements.variant.value;
        out.innerHTML=['№ 5330 · v1 · 1 000 ₽ · оплата',['№ 5330 · v1 · 1 000 ₽ · оплата','№ 5330 · v1 · 900 ₽ · оплата','№ 5330 · v2 · 1 000 ₽ · возврат'][mode]]
          .map(t=>'<div class="df-row">'+t+'</div>').join('')
          +metric(['1 000 ₽','Нужна сверка','0 ₽'][mode],['Одной копии достаточно.','Пара (заказ, версия) совпала, значения разошлись.','Возврат пришёл с большим номером версии.'][mode]);
      });
  }
  function mix(box) {
    return lab(box,'Тысяча посетителей','Поставьте 80% новых посетителей. Сравните результат при долях покупателей первой и второй недель.',
      range('share','Доля новых',0,100,40,10)+radio('week',['Конверсия 10 и 20%','Конверсия 15 и 25%']),
      (form,out)=>{
        const share=+form.elements.share.value, next=+form.elements.week.value;
        form.querySelector('output').value=share+'%';
        const x=share*10*(.10+.05*next), y=(100-share)*10*(.2+.05*next);
        out.innerHTML=bars([['Новые',1000*x,'accent'],['Вернулись',2000*y,'c2']],500000)
          +metric(num(1000*x+2000*y)+' ₽',num(x+y)+' заказов · конверсия '+num((x+y)/10)+'%')
          +'На одного посетителя приходится '+num(x+2*y)+' ₽. На покупателя — '+num((1000*x+2000*y)/(x+y))+' ₽.';
      });
  }
  function bridge(box) {
    return lab(box,'Одна разница, два расчёта','Поменяйте порядок подстановки. Какие числа сохранились?',
      radio('first',['Сначала состав','Сначала конверсия']),(form,out)=>{
        const mid=+form.elements.first.value?360000:160000;
        out.innerHTML=bars([['Первая неделя',280000,'c1'],['Условная неделя',mid,'c2'],['Вторая неделя',220000,'accent']],360000)
          +metric('−60 000 ₽','Шаг 1  ·  '+sign(mid-280000)+' ₽     /     Шаг 2  ·  '+sign(220000-mid)+' ₽');
      });
  }
  function tariff(box) {
    return lab(box,'Переговоры с перевозчиком','Проверьте 80, 50 и 200 ₽. Участники и их заказы остаются прежними.',
      range('fee','За выкупленный заказ',0,250,80,1),(form,out)=>{
        const fee=+form.elements.fee.value, {delta,low,high}=interval(fee);
        form.querySelector('output').value=fee+' ₽';
        const x=n=>(n+35)/55*100;
        out.innerHTML=metric(sign(delta)+' ₽','Разница B − A на участника')
          +`<div class="df-axis"><i style="left:${x(low)}%;width:${x(high)-x(low)}%"></i><b style="left:${x(delta)}%"></b></div>`
          +`<div class="df-scale"><span>−35 ₽</span><span>0</span><span>+20 ₽</span></div>`
          +'<strong>95% · от '+sign(low)+' до '+sign(high)+' ₽</strong><br>'
          +(low>0?'По расчёту порог пройден.':high<0?'Обе границы ниже нуля.':'Внутри интервала есть ноль. Порог не пройден.')
          +' При цене '+fee+' ₽ счёт за 300 доставок составит '+num(fee*300)+' ₽.'
          +(fee===80?' Это условия пилота.':' Это сценарий при неизменном поведении.');
      });
  }
  function memo(box) {
    const labels=['Решение','На какие числа вы опираетесь','Что может изменить вывод','Кто и когда проверит следующий шаг'];
    const widget=lab(box,'Записка владелице','Составьте записку своими словами. Скачайте текст до ухода со страницы. Черновик хранится только до закрытия урока.',
      labels.map((label,i)=>`<label>${i+1}. ${label}<textarea maxlength="1200" rows="2"></textarea></label>`).join('')+
      '<button class="btn small accent" type="button" data-memo>Скачать записку</button>',(form,out)=>{
        const count=[...form.querySelectorAll('textarea')].filter(el=>el.value.trim()).length;
        out.textContent='Заполнено разделов — '+count+' из 4. '+(count===4?'Сверьте доводы с критериями в review.md.':'Можно скачать и черновик.');
        form.querySelector('[data-memo]').disabled=!count;
      });
    const button=box.querySelector('[data-memo]');
    button.onclick=()=>{
      const note=[...box.querySelectorAll('textarea')].map((el,i)=>'## '+labels[i]+'\n\n'+el.value.trim()).join('\n\n');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob(['# Решение по доставке\n\n'+note],{type:'text/markdown;charset=utf-8'}));
      a.download='delivery-memo.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    return widget;
  }
  return {scene,journal,keys,mix,bridge,tariff,memo};
})();
