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

const blocks=[
    ['И','Правила',10,blue],['В','Вопрос',8,'#99a9c7'],['П','Показ',14,teal],
    ['Ф','Вручение',16,iris],['К','Проверка',12,coral],['Д','Переписка',20,'#ffd680'],['О','Ответ',12,'#e3efff']
  ];
  const fill=(ids,r)=>ids.flatMap(i=>Array(i===6?r:blocks[i][2]).fill(i));
  function frame(k){
    const choices=[[],[],[5,2],[2,3],[2,3],[2,3,4],[2,3],[2,3]][k];
    const reserve=[0,12,12,12,12,12,16,12][k];
    const ids=[0,1,...choices,...(reserve?[6]:[])], used=fill(ids,reserve), free=64-used.length;
    const note=['Правила и вопрос','Остаётся 34 места','Вручение не вошло','Две нужные записи','Четыре свободных','Не хватает 8 мест','Предел достигнут','42 − 29 = 13 минут'][k];
    let art=text(10,22,'ОКНО ЗАПРОСА',faint,13,650)+text(360,22,used.length+' из 64',free<0?coral:teal,19,650,'end');
    for(let i=0;i<64;i++){
      const n=used[i],x=10+23*(i%8),y=51+23*Math.floor(i/8);
      art+=rect(x,y,19,19,'#162038',4,line);
      if(n!==undefined){
        const c=blocks[n][3],m=rect(x,y,19,19,c,4)+text(x+9.5,y+14,blocks[n][0],dark,11.5,700,'middle');
        art+=motion(m,0,-6,(i%8)*.022+Math.floor(i/8)*.032);
      }
    }
    ids.forEach((v,j)=>{
      const y=65+29*j;
      const [letter,name,count,c]=blocks[v];
      art+=rect(209,y-13,16,16,c,4)+text(217,y-1,letter,dark,11,700,'middle')+text(232,y,name,faint,14)+text(359,y,v===6?reserve:count,white,15,640,'end');
    });
    if(free<0)art+=text(10,259,'Ещё 8 токенов за пределом окна',coral,14,600);
    else art+=text(10,259,'Осталось мест',faint,14)+text(360,259,free,teal,17,640,'end');
    art+=path('M10 274 H360',line,1)+motion(text(186,306,note,free<0?coral:teal,20,650,'middle'),0,8,.1);
    return [note+'. Занято '+used.length+' из 64.',art];
  }
  const questions=['Что обещали?','На сколько дольше ехали?','Что дала бы карта в сравнении с показом?'];
  const needs=[[2],[2,3],[2,4]];
  const qrow=row('q','Вопрос',questions.map((t,i)=>[i,t]));
  function lab(box){
    const toggles='<div class="ai-row"><strong>Фрагменты</strong><div class="ai-opts">'+[2,3,4,5].map(i=>b('p'+i,1,blocks[i][1]+' · '+blocks[i][2])).join('')+'</div></div>';
    return panel(box,'Соберите запрос','Сначала проверьте, хватает ли записей для ответа. Затем увеличьте резерв. На каком значении запрос перестанет помещаться?',
      qrow+toggles+range('reserve','Резерв для ответа',4,28,12),{q:'1',p2:1,p3:1,p4:0,p5:0,reserve:12},s=>{
        const parts=[2,3,4,5].filter(n=>+s['p'+n]===1);
        const ids=[0,1,...parts,6],used=fill(ids,s.reserve),free=64-used.length;
        const cells=Array.from({length:64},(_,i)=>used[i]===undefined?'<span class="empty"></span>':`<span style="background:${blocks[used[i]][3]}">${blocks[used[i]][0]}</span>`).join('');
        const miss=needs[s.q].filter(n=>!parts.includes(n));
        const extra=parts.filter(n=>!needs[s.q].includes(n));
        const legend=ids.map(n=>`<span style="--c:${blocks[n][3]}">${blocks[n][0]} · ${blocks[n][1]} ${n===6?s.reserve:blocks[n][2]}</span>`).join('');
        const list=arr=>arr.map(n=>'«'+blocks[n][1]+'»').join(', ');
        const facts=miss.length?'Нет обязательных записей — '+list(miss)+'.':'Все нужные записи выбраны.';
        const fit=free<0?'Не хватает мест — '+(-free)+'.':free?'Осталось мест — '+free+'.':'Ровно 64 токена, запрос помещается.';
        const last=extra.length?' Можно убрать '+list(extra)+'.':!miss.length&&free>=0?' Это самый короткий подходящий набор фрагментов.':'';
        return [`<div class="ai-viz"><div class="ai-key"><b>${used.length} из 64</b><span>Вход ${used.length-s.reserve} + резерв ${s.reserve}</span></div><div class="ai-pieces" aria-hidden="true">${cells}</div><div class="ai-legend">${legend}</div></div>`,fit+' '+facts+last,questions[s.q]+' Набор '+list(parts)+', резерв '+s.reserve+'.'];
      },(s,key,val)=>{s[key]=key[0]==='p'?(s[key]?0:1):val});
  }
  function test(box){
    const orders=[[5,4,2,3],[4,2,3,5],[2,3,4,5],[3,2,5,4]];
    return panel(box,'Что попадёт в первые 34 места','Оставьте 34 места и меняйте порядок записей. Программа берёт строку целиком или пропускает её. Как сохранить и показ, и вручение?',
      row('start','Начать с',[[0,'Переписки'],[1,'Проверки'],[2,'Показа'],[3,'Вручения']])+range('space','Доступно мест',20,52,34),{start:'0',space:34},s=>{
        let left=s.space;const selected=[];
        const html=orders[s.start].map((n,i)=>{
          const [,name,len]=blocks[n],take=left>=len;
          if(take){left-=len;selected.push(n)}
          return `<li>${i+1}. ${name} · ${len}<span style="color:${take?teal:coral}">${take?'Взяли':'Пропуск'} · осталось ${left}</span></li>`;
        }).join('');
        const miss=needs[1].filter(n=>!selected.includes(n));
        const msg=!miss.length?'Обе записи на месте. Разница подтверждается.':s.space<30?'Для двух нужных записей требуется хотя бы 30 мест. Изменения порядка недостаточно.':miss.length===2?'Не вошли обе нужные записи. Начните с показа или вручения.':'Не хватает записи «'+blocks[miss[0]][1]+'». Место занял другой фрагмент.';
        return [`<div class="ai-viz"><ol class="ai-sequence">${html}</ol></div>`,msg,'Допустимо '+s.space+'. Порядок — '+orders[s.start].map(v=>blocks[v][1]).join(', ')+'.'];
      });
  }

  window.PAGE = {
    ...{"id":"ai-1-3","short":"AI · 1.3","title":"Что поместится в запрос","where":"модуль «AI-инженерия», тема 01 «Что помощник знает о заказе», урок 1.3","aiData":"учебное окно в 64 токена, 10 на правила, 8 на вопрос, фрагменты на 14, 16, 12 и 20 токенов"},
    scene: { parts:[{"n":"01","name":"Окно","s":[0,1]},{"n":"02","name":"Отбор","s":[2,3]},{"n":"03","name":"Граница","s":[4,5]},{"n":"04","name":"Проверка","s":[6,7]}], steps:[{"title":"Всего 64 места","body":"<p>В&nbsp;учебном окне 64 клетки. Десять займёт инструкция, восемь&nbsp;— вопрос покупателя вместе с&nbsp;оформлением.<\/p>","dur":5600},{"title":"Место для ответа","body":"<p>Оставим для&nbsp;продолжения 12 клеток. На&nbsp;дополнительные сведения остаётся 34.<\/p>","dur":5600},{"title":"Длинная переписка","body":"<p>Старые сообщения заняли 20 мест. Помещается показ длиной 14, но&nbsp;куда положить ещё и&nbsp;длительность поездки?<\/p>","dur":5600},{"title":"Что просит покупатель","body":"<p>Уберём повтор вопроса. Возьмём запись о&nbsp;показе на&nbsp;14&nbsp;токенов и&nbsp;вручении на&nbsp;16.<\/p>","dur":5600},{"title":"Всего четыре свободных","body":"<p>На&nbsp;входе 48&nbsp;токенов. Ещё 12 оставлены для&nbsp;продолжения. Свободны четыре клетки.<\/p>","dur":5600},{"title":"Лишняя справка","body":"<p>Проверочный прогноз требует ещё 12 мест. Четыре есть, восьми не&nbsp;хватает. Вопрос о&nbsp;поездке можно решить без этой справки.<\/p>","dur":5600},{"title":"Ровно по границе","body":"<p>Вернёмся к&nbsp;двум нужным записям. Увеличим резерв до&nbsp;16. Все 64 места распределены.<\/p>","dur":5600},{"title":"Сначала доказательства","body":"<p>Показ и&nbsp;вручение дают 29 и&nbsp;42&nbsp;минуты. Разницу в&nbsp;13&nbsp;минут можно проверить ещё до&nbsp;того, как модель составит фразу.<\/p>","dur":5600}], info:"Место для ответа", legend:'', hud:[], aiNote:"учебное окно в 64 токена, 10 на правила, 8 на вопрос, фрагменты на 14, 16, 12 и 20 токенов", mount:mount },
    widgets:{ lab, test },
    code:{"demo":{"title":"Проверяем состав и размер запроса","badge":"Python 3.11","lang":"python","code":"import csv\n\nwith open(\"parts.csv\", encoding=\"utf-8\") as file:\n    parts = {r[\"name\"]: int(r[\"tokens\"])\n             for r in csv.DictReader(file)}\n\nneed = {\"shown\", \"actual\"}\npicked = {name: n for name, n in parts.items() if name in need}\nreserve = 12\nused = 10 + 8 + sum(picked.values()) + reserve\nprint(\"Занято\", used)\nprint(\"Все записи есть\", need <= picked.keys())\nprint(\"В пределах окна\", used <= 64)","out":"Занято 60\nВсе записи есть True\nВ пределах окна True"}},
    questions:{
    q1: {"sec":"method","q":"Лимит — 64 токена. Правило и вопрос занимают 18, показ и вручение ещё 30. Оставим 12 на ответ. Войдёт ли расчёт инженера длиной 12 токенов?","opts":[["Да, останется 4 токена"],["Нет, не хватит 8 токенов",1],["Нет, не хватит 12 токенов"]],"why":"После резерва останется 64 − 18 − 30 − 12 = 4 токена. Расчёту нужно 12, значит, не хватает ещё восьми."},
    q2: {"sec":"check","q":"Покупатель спрашивает, сколько минут ему обещали при отправке. Какой одной записи достаточно?","opts":[["О показе срока",1],["О пересчёте маршрута"],["О вручении"]],"why":"Показ подтверждает 29 минут при отправке. При пересчёте вышло 44 минуты, а по отметке о вручении поездка заняла 42 минуты."},
    q3: {"sec":"check","q":"Переписка и контрольный расчёт заняли 32 из 34 мест. Почему по ним нельзя узнать, на сколько минут поездка оказалась дольше обещанного?","opts":[["На запись о вручении нужно ровно 34 места"],["Контрольный расчёт сделан до поездки"],["Нет обещанного срока и времени в пути",1]],"why":"Для сравнения нужны показ и вручение. Они занимают 14 + 16 = 30 мест, так что их можно взять вместо переписки и расчёта."},
    q4: {"sec":"check","q":"Для ответа нужны показ (shown) и вручение (actual). Выбрали только shown, длина укладывается в лимит. Какой результат даст проверка?","opts":[["True, есть одно совпадение"],["False, не хватает actual",1],["True, размер в пределах нормы"]],"why":"Запись need <= picked.keys() проверяет наличие всех нужных имён. Лимит программа проверяет отдельно.","code":"need <= picked.keys()","lang":"python"},
    q5: {"sec":"check","q":"Проверки набора записей и его размера дали True. Что это означает?","opts":[["Нужные записи выбраны и помещаются",1],["Модель верно назвала оба срока"],["Все записи в журнале относятся к заказу"]],"why":"Код проверил имена и длины. Он не вызывал модель и не устанавливал достоверность исходного журнала."}
    },
    glossary:{"t1":{"t":"Контекстное окно","en":"context window","d":"Предельный объём последовательности, которую модель может обработать в заданном режиме. В учебной задаче вход и продолжение помещаются в одно окно."},"t2":{"t":"Резерв","en":"output allowance","d":"Место, которое программа оставляет для возможного продолжения при сборке запроса. Фактический ответ может быть короче."},"t3":{"t":"Фрагмент","en":"chunk","d":"Часть документа, которую программа может включить в запрос. В этом примере каждая запись передаётся целиком."},"t4":{"t":"Основание","en":"supporting evidence","d":"Сведения, по которым можно проверить конкретную часть ответа. Для разницы двух величин нужны обе величины в сопоставимых единицах."},"t5":{"t":"Запас","en":"headroom","d":"Незанятое место после учёта входных данных и резерва для продолжения."}},
    materials:[["example.py","Проверка из урока"],["parts.csv","Условные длины четырёх фрагментов в токенах"],["practice.md","Условие и данные для проверки"],["solution.py","Решение самостоятельной работы с пояснением"],["ai-1-3-context-budget.md","Текст урока с заданиями в формате Markdown"]],
    prompts:[["Подобрать набор","Задайте вопрос о заказе № 1313 и дайте мне выбрать минимальный набор записей. Сперва проверьте их смысл, потом длину."],["Проверить границу","Дайте мне задачу с другим резервом для ответа. Не подсказывайте решение, пока я не посчитаю объём входа самостоятельно."]]
  };
})();
