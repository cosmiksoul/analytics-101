(function () {
  'use strict';
// Данные сцены вычисляются по шагу и позиции воспроизведения.
  const teal = '#59e2c3', coral = '#ff9d87', iris = '#b7acff',
        white = '#edf4ff', blue = '#8dc8ff', faint = '#b1c2d7', line = '#324260', dark = '#111c30';
  const sw = [iris,teal,coral];
  const text = (x,y,t,c=white,sz=15,weight=550,a='start') =>
    `<text x="${x}" y="${y}" fill="${c}" text-anchor="${a}" style="font:${weight} ${sz}px var(--ui);font-variant-numeric:tabular-nums">${t}</text>`;
  const rect = (x,y,w,h,fill,rad=6,stroke='none') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${rad}" stroke="${stroke}"/>`;
  const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path = (d,c,w=2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function mount(root,api){
    root.innerHTML=`<svg class="ai-scene" role="img" viewBox="0 0 372 324"></svg>`;
    const svg=root.firstElementChild;
    let last='',anim;
    return {render(k,p){
      const step=String(k);
      if(step!==last){
        const [title,picture]=frame(k);
        svg.setAttribute('aria-label',title);
        svg.innerHTML=picture;
        anim=[...svg.querySelectorAll('[data-move]')].map(el=>[el,el.dataset.move.split(',').map(Number)]);
        last=step;
      }
      for(const [el,[dx,dy,offset=0]] of anim){
        const t=Math.max(0,Math.min(1,(p-offset)*2.3));
        const remain=(1-t)*(1-t)*(1-t);
        el.setAttribute('transform','translate('+(dx*remain)+' '+(dy*remain)+')');
        el.setAttribute('opacity',String(1-.48*remain));
      }
    }};
  }
  const motion=(s,x,y=0,delay=0)=>`<g data-move="${x},${y},${delay}">${s}</g>`;
  const b=(name,value,label,selected=false)=>`<button type="button" class="ai-choice" data-key="${name}" data-val="${value}" aria-pressed="${selected}">${label}</button>`;
  const row=(name,label,opts)=>`<div class="ai-row" role="group" aria-label="${label}"><strong>${label}</strong><div class="ai-opts">${opts.map(([v,t])=>b(name,v,t)).join('')}</div></div>`;
  const range=(key,title,a,z,v)=>`<label class="ai-slide"><span>${title}</span><input type="range" min="${a}" max="${z}" step="1" value="${v}" data-input="${key}"><output></output></label>`;
  function panel(box,title,hint,controls,initial,view,change){
    box.innerHTML=`<div class="block-hd"><span class="t">${title}</span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div>
      <div class="ai-shell"><div class="ai-hint">${hint}</div><div class="ai-controls">${controls}</div><div class="ai-result"></div>
      <div class="ai-msg" role="status" aria-live="polite"></div></div>`;
    const result=box.querySelector('.ai-result'), status=box.querySelector('.ai-msg');
    let s={...initial},desc='';
    function update(){
      for(const el of box.querySelectorAll('[data-key]')){
        const key=el.dataset.key;
        el.setAttribute('aria-pressed',String(String(s[key])===el.dataset.val));
      }
      for(const el of box.querySelectorAll('[data-input]')){
        const key=el.dataset.input;
        el.value=s[key];
        const shown=key==='draw'?(+s[key]/100).toFixed(2).replace('.',','):String(s[key]);
        el.parentElement.querySelector('output').textContent=shown;
        el.setAttribute('aria-valuetext',shown);
      }
      const [html,msg,extra='']=view(s,box);
      result.innerHTML=html;status.textContent=msg;
      desc=title+'. '+extra+' '+msg;
    }
    function apply(key,val){
      if(change)change(s,key,val);else s[key]=val;
      update();
    }
    box.addEventListener('click',ev=>{
      if(ev.target.closest('[data-reset]')){s={...initial};update();return}
      const el=ev.target.closest('[data-key]');
      if(el&&!el.disabled)apply(el.dataset.key,el.dataset.val);
    });
    box.addEventListener('input',ev=>{if(ev.target.dataset.input)apply(ev.target.dataset.input,Number(ev.target.value))});
    update();return {describe:()=>desc};
  }

const tokens=[44,29,42];
  const pct=x=>(100*x).toLocaleString('ru-RU',{maximumFractionDigits:2})+'%';
  function dist(set,t){
    const w=(+set===1?[6,3,1]:[2,6,2]).map(v=>Math.pow(v,1/+t));
    const sum=w.reduce((x,y)=>x+y);
    return {w,sum,prob:w.map(v=>v/sum)};
  }
  function pick(d,draw,max){
    if(max)return d.w.indexOf(Math.max(...d.w));
    // Жребий — целое число сотых. Сравнение без округления видимых процентов.
    let acc=0;
    for(let i=0;i<3;i++){acc+=d.w[i];if(draw*d.sum<acc*100)return i}
    return 2;
  }
  function frame(k){
    const d=dist(1,k>=4?.5:1);
    const chosen=[-1,-1,0,1,-1,0,1,1][k];
    const notes=['Продолжить фразу','Всего 10 билетов','Самый большой вес у 44','Жребий 0,65 выбирает 29','Сумма весов теперь 46','Тот же жребий выбирает 44','На экране было 29 минут','Шанс числа 29 упал до 19,57%'];
    let art=text(10,18,'ОДИН ШАГ',faint,12,650)+text(360,19,k>=4?'T = 0,5':'T = 1',blue,16,600,'end');
    art+=rect(9,31,354,44,dark,11,line)+text(25,59,'При отправке вам показали',white,16,550)+rect(280,40,65,26,'#203753',5)+text(312,59,chosen>=0?tokens[chosen]:'…',chosen>=0?sw[chosen]:white,19,700,'middle');
    for(let j=0;j<3;j++){
      const x=64+122*j,c=sw[j],on=chosen===j;
      art+=path(`M186 75 C186 95 ${x} 94 ${x} 120`,on?c:line,on?3:2);
      const n=rect(x-53,119,106,82,on?'#233553':dark,10,on?c:line)+text(x,148,tokens[j],c,26,670,'middle')+text(x,171,pct(d.prob[j]),white,16,600,'middle')+text(x,190,'Вес '+d.w[j],faint,13,500,'middle');
      art+=motion(n,0,9,.07*j);
    }
    const a=12,w=348,y=239;
    let x=a;
    for(let j=0;j<3;j++){
      const dx=w*d.prob[j];
      art+=rect(x,y,dx,22,sw[j],1.5);
      if(dx>28)art+=text(x+dx/2,y+16,tokens[j],dark,14,700,'middle');
      x+=dx;
    }
    if(k===3||k===5){
      const m=a+w*.65;
      art+=motion(path(`M${m} 232 v34`,white,3)+text(m,226,'0,65',white,15,600,'middle'),k===3?-84:0,0,.1);
    }else if(k===6||k===7)art+=text(186,226,'Проверка по журналу',teal,14,550,'middle');
    art+=text(a,280,'0',faint,13)+text(a+w,280,'1',faint,13,500,'end')+motion(text(186,309,notes[k],k===5?iris:teal,17,650,'middle'),0,6,.22);
    return [notes[k]+'. Веса '+d.w.join(', '),art];
  }
  const weights=row('set','Веса для 44, 29, 42',[[1,'6 · 3 · 1'],[2,'2 · 6 · 2']]);
  const temps=row('t','Температура',[[0.5,'0,5'],[1,'1'],[2,'2']]);
  function lab(box){
    const controls=weights+temps+row('mode','Способ выбора',[['sample','Жеребьёвка'],['max','Лидер']])+range('draw','Жребий',0,99,65);
    return panel(box,'Какое число выпадет','Передвиньте метку к границе двух участков. Измените температуру, оставив метку на месте. Какое число вы получите теперь?',
      controls,{draw:65,set:'1',t:'1',mode:'sample'},(s,el)=>{
        const d=dist(s.set,s.t),max=s.mode==='max',i=pick(d,s.draw,max);
        el.querySelector('[data-input]').disabled=max;
        el.querySelector('.ai-slide').hidden=max;
        const bars=d.prob.map((p,j)=>`<div class="ai-line"><b style="color:${sw[j]}">${tokens[j]}</b><i><span style="background:${sw[j]};width:${p*100}%"></span></i><em>${pct(p)}</em></div>`).join('');
        const rail=`<div class="ai-rail">${d.prob.map((p,j)=>`<i style="background:${sw[j]};width:${100*p}%;position:relative">${p>.12?'<b style="position:absolute;inset:1px 0;color:#101425;text-align:center;font-style:normal">'+tokens[j]+'</b>':''}</i>`).join('')}<span class="ai-pointer" style="left:${s.draw}%"></span></div>`;
        const label=max?'При выборе лидера жребий не используется.':'Жребий '+(s.draw/100).toFixed(2).replace('.',',')+'.';
        const chosen=tokens[i],msg=(max?'Лидер':'По жребию')+' — '+chosen+'. '+['Это повторный расчёт. Покупатель видел 29 минут.','Совпадает с показом в 29 минут.','Это время в пути. На экране было 29 минут.'][i];
        return [`<div class="ai-viz"><div class="ai-key"><span>Токен</span><span>Шанс при жеребьёвке</span></div>${bars}${max?'':rail}<div>${label} Веса после пересчёта — ${d.w.map(v=>v.toLocaleString('ru-RU',{maximumFractionDigits:3})).join(' · ')}.</div></div>`,msg,'Набор '+s.set+', температура '+s.t+'. '+label];
      });
  }
  function test(box){
    const draws=[65,14,34,91,72,5,85,58,26,44,90,35,16,78,61,87,9,47,94,51];
    return panel(box,'Одна серия при разных условиях','Знак ✓ означает, что число совпало с записью в журнале. Измените температуру и сравните, какие числа выпали на тех же местах.',
      weights+temps+row('n','Длина серии',[[5,'5 попыток'],[10,'10 попыток'],[20,'20 попыток']]),{set:'1',t:'1',n:'5'},s=>{
        const d=dist(s.set,s.t),ds=draws.slice(0,+s.n),picks=ds.map(m=>pick(d,m,false)),n=picks.filter(i=>i===1).length;
        const grid=picks.map((j,i)=>`<div class="${j===1?'hit':''}"><small>${(ds[i]/100).toFixed(2).replace('.',',')}</small>${tokens[j]}${j===1?'✓':''}</div>`).join('');
        const msg=`Верный срок выпал ${n} из ${s.n} раз. В этой серии это ${pct(n/+s.n)}. Расчётный шанс за одну попытку — ${pct(d.prob[1])}.`;
        return [`<div class="ai-viz"><div class="ai-grid">${grid}</div></div>`,msg,'Температура '+s.t+', набор '+s.set+'.'];
      });
  }

  window.PAGE = {
    ...{"id":"ai-1-2","short":"AI · 1.2","title":"Как модель выбирает продолжение","where":"модуль «AI-инженерия», тема 01 «Что помощник знает о заказе», урок 1.2","aiData":"три условных токена 44, 29 и 42, два учебных набора весов и запись о показанных 29 минутах"},
    scene: { parts:[{"n":"01","name":"Фраза","s":[0,1]},{"n":"02","name":"Два правила","s":[2,3]},{"n":"03","name":"Температура","s":[4,5]},{"n":"04","name":"Проверка","s":[6,7]}], steps:[{"title":"Пауза перед числом","body":"<p>Начало ответа уже написано. В&nbsp;учебном словаре у&nbsp;каждого из&nbsp;трёх чисел есть свой токен.<\/p>","dur":5600},{"title":"Три продолжения","body":"<p>Шесть билетов отданы числу 44, три&nbsp;— числу 29 и&nbsp;один&nbsp;— числу 42. У&nbsp;каждого билета одинаковый шанс.<\/p>","dur":5600},{"title":"Выбираем лидера","body":"<p>У&nbsp;числа 44 больше всего билетов. Пока веса остаются такими же, жадный выбор каждый раз даёт 44.<\/p>","dur":5600},{"title":"Бросаем жребий","body":"<p>Метка 0,65 попала на&nbsp;участок 29. На&nbsp;этом шаге результат отличается от&nbsp;выбора лидера.<\/p>","dur":5600},{"title":"Квадраты весов","body":"<p>При&nbsp;температуре 0,5 веса стали равны 36, 9 и&nbsp;1. Разделим каждый на&nbsp;их сумму, равную 46.<\/p>","dur":5600},{"title":"Метка осталась на месте","body":"<p>Первый участок вырос до&nbsp;78,26%. Теперь тот же жребий 0,65 приводит к&nbsp;числу 44.<\/p>","dur":5600},{"title":"Сверяем с покупкой","body":"<p>Запись о&nbsp;показе подтверждает 29&nbsp;минут. Число 44 относится к&nbsp;повторному расчёту.<\/p>","dur":5600},{"title":"Что изменилось","body":"<p>Шанс выбрать 29 упал с&nbsp;30% до&nbsp;19,57%. В&nbsp;этом примере более предсказуемый выбор реже совпадает с&nbsp;записью о&nbsp;показе.<\/p>","dur":5600}], info:"Выбор продолжения", legend:'', hud:[], aiNote:"три условных токена 44, 29 и 42, два учебных набора весов и запись о показанных 29 минутах", mount:mount },
    widgets:{ lab, test },
    code:{"demo":{"title":"Одна метка при двух температурах","badge":"Python 3.11","lang":"python","code":"import csv\n\nwith open(\"weights.csv\", encoding=\"utf-8\") as file:\n    rows = list(csv.DictReader(file))\n\ndef choose(column, temperature, draw):\n    weights = [int(r[column]) ** (1 / temperature) for r in rows]\n    total = sum(weights)\n    stop = draw * total\n    end = 0\n    for row, weight in zip(rows, weights):\n        end += weight\n        if stop < end:\n            return row[\"token\"]\n\nfor t in (1, 0.5):\n    print(t, choose(\"first\", t, 0.65))","out":"1 29\n0.5 44"}},
    questions:{
    q1: {"sec":"method","q":"Варианты 44, 29 и 42 идут по порядку с весами 6, 3 и 1. Какой результат даст каждый способ при метке 0,65 и температуре 1?","opts":[["Жеребьёвка — 44, жадный выбор — 29"],["Жеребьёвка — 44, жадный выбор — 44"],["Жеребьёвка — 29, жадный выбор — 44",1]],"why":"Метка лежит между 0,60 и 0,90. Этот участок принадлежит 29. У числа 44 самый большой вес, поэтому при жадном выборе побеждает оно."},
    q2: {"sec":"check","q":"У числа 44 в первом наборе при температуре 1 стоит 60%. Что это за вероятность?","opts":[["Что модель продолжит фразу числом 44",1],["Что поездка займёт 44 минуты"],["Что покупателю показали срок 44 минуты"]],"why":"Модель выбирает продолжение фразы. Сведения о поездках и показах хранятся отдельно, их частоты из этих трёх весов не узнать."},
    q3: {"sec":"check","q":"При той же метке 0,65 после снижения температуры до 0,5 выпало 44 вместо 29. Почему?","opts":[["Участок числа 29 стал длиннее"],["Участок числа 44 стал длиннее",1],["Число 29 перешло в конец шкалы"]],"why":"Шанс первого варианта вырос с 60% до 78,26%. Участок накрыл отметку 0,65. Порядок и сведения о заказе остались прежними."},
    q4: {"sec":"check","q":"Функция перебирает значения 44, 29 и 42 по порядку. Соответствующие границы end равны 6, 9 и 10. Что она вернёт при stop = 6?","opts":[["44"],["42"],["29",1]],"why":"При первой границе 6 условие 6 < 6 ложно. На следующем шаге граница равна 9, и функция возвращает 29. До последнего участка она уже не дойдёт.","code":"if stop < end:\n    return row[\"token\"]","lang":"python"},
    q5: {"sec":"check","q":"В пяти попытках 29 выпало два раза. Что мы узнали?","opts":[["Доля числа 29 в этих попытках — 40%",1],["Шанс получить 29 в одной попытке — 40%"],["В следующих пяти попытках будет 40%"]],"why":"Два из пяти дают 40%. Одна короткая серия не определяет точную вероятность и не предписывает результат следующей."}
    },
    glossary:{"t1":{"t":"Токен","en":"token","d":"Единица из словаря модели. Ей может соответствовать слово, часть слова, знак или фрагмент записи числа."},"t2":{"t":"Токенизатор","en":"tokenizer","d":"Программа, которая переводит исходный текст в последовательность единиц из словаря и их номеров."},"t3":{"t":"Распределение вероятностей","en":"probability distribution","d":"Список всех рассматриваемых исходов и их вероятностей. В сумме вероятности дают единицу."},"t4":{"t":"Жадный выбор","en":"greedy decoding","d":"На каждом шаге выбирают самый вероятный токен для уже набранного текста."},"t5":{"t":"Выборка","en":"sampling","d":"В этом уроке случайный выбор одного продолжения с учётом вероятностей вариантов."},"t6":{"t":"Температура","en":"temperature","d":"Параметр, который перед случайным выбором делает распределение более ровным или сильнее выделяет лидера."}},
    materials:[["example.py","Проверка из урока"],["weights.csv","Два учебных набора весов для одного шага. Веса заданы для опыта"],["practice.md","Условие и данные для проверки"],["solution.py","Решение самостоятельной работы с пояснением"],["ai-1-2-next-token.md","Текст урока с заданиями в формате Markdown"]],
    prompts:[["Пересчитать границу","Предложите новое положение метки. Спросите меня, какое число выпадет при каждой из двух температур. Дождитесь моего ответа и только потом проверьте расчёт."],["Разобрать ошибку","Я считаю, что самое вероятное число и есть правильный ответ. Помогите проверить это предположение на истории заказа № 1313."]]
  };
})();
