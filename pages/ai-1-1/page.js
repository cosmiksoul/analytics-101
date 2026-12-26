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

function frame(k){
    const times=['12:05','11:15','11:57','12:00','12:05','12:05','12:05','12:05'];
    const notes=['Какой срок был на экране?','Карта опоздала на 10 мс','Посылка вручена в 11:57','Отметка пришла в 12:00','Прогноз после проверки','Смотрим на первый показ','42 − 29 = 13 минут','Обещали 29, в пути 42 минуты'];
    const filter=[[0,1,2],[0],[1],[1],[2],[0],[0,1],[0,1]][k];
    const colors=[teal,blue,iris];
    let art=text(10,20,'14 марта  ·  № 1313',faint,15)+text(360,21,times[k],white,19,650,'end');
    // Схематичный маршрут посылки. Шкала ниже отмечает события по порядку.
    art+=path('M18 88 H56 Q76 88 76 68 V60 Q76 44 97 44 H145 Q166 44 166 62 V80 Q166 98 184 98 H238 Q256 98 256 78 V65 Q256 48 274 48 H333',line,9);
    art+=path('M18 88 H56 Q76 88 76 68 V60 Q76 44 97 44 H145 Q166 44 166 62 V80 Q166 98 184 98 H238 Q256 98 256 78 V65 Q256 48 274 48 H333',k===1?faint:teal,2.4);
    art+=dot(18,88,7,teal)+dot(18,88,3,dark)+text(9,115,'11:15',teal,14);
    art+=path('M317 50 L334 35 L351 50 M322 46 V61 H346 V46 M331 61 V51 H337 V61',white,2)+text(357,86,k===1?'в пути':'11:57',k===1?faint:white,14,550,'end');
    const point=k===1?[42,88]:[306,48];
    art+=motion(`<g transform="translate(${point.join(' ')})">`+rect(-12,-11,24,22,'#1b3842',4,teal)+path('M-12 -4 H12 M-3 -11 V-2 H3 V-11',teal,1.5)+'</g>',k===1?-20:-24);
    art+=text(10,144,'ЗАПИСИ В ПОДДЕРЖКЕ',faint,12,650);
    const labels=['Показ','Вручение','Проверка'], stamp=['11:15','12:00','12:05'];
    for(let i=0;i<3;i++){
      const x=9+i*121,active=filter.includes(i),arrived=k===0||k>=[1,3,4][i],c=active?colors[i]:faint;
      const shape=rect(x,156,111,98,active?'#142942':dark,11,active?c:line)+text(x+55,178,labels[i],c,14,600,'middle')+
        text(x+55,212,arrived?['29','42','44'][i]:'—',c,30,670,'middle')+
        text(x+55,239,arrived?stamp[i]:(i===1&&k===2?'ждём':'нет записи'),faint,13,500,'middle');
      art+=active?motion(shape,0,8,.08*i):shape;
    }
    art+=text(10,277,'Значения в минутах',faint,13);
    art+=motion(text(186,310,notes[k],teal,18,640,'middle'),0,6,.16);
    return [notes[k]+'. Доступные записи на '+times[k],art];
  }
  const sources={'1313':[['11:15',29],['12:00',42],['12:05',44]],'1314':[['11:30',29],['12:07',36],['12:12',33]]};
  const titles=['Срок на экране','Время в пути','Прогноз при проверке'];
  function lab(box){
    const controls=row('order','Заказ',[['1313','№ 1313'],['1314','№ 1314']])+
      row('ask','Что ищем',[[0,'Что обещали?'],[1,'Сколько ждал?'],[2,'Что дала проверка?']])+
      row('now','Время запроса',['11:58','12:00','12:05','12:06','12:07','12:12'].map(t=>[t,t]))+
      row('show','Запись о показе',[[1,'Доступна'],[0,'Убрать']]);
    return panel(box,'Какие сведения доступны сейчас','Попробуйте для заказа № 1313 получить два разных ответа, меняя только вопрос. Вернитесь к 11:58. Что к этому времени успел узнать оператор?',controls,
      {order:'1313',ask:'0',now:'12:05',show:'1'},s=>{
        const i=+s.ask,entries=sources[s.order],known=entries.map(([time],j)=>time<=s.now&&(j!==0||s.show==='1'));
        const list=entries.map(([t,v],j)=>{
          const on=j===i,ok=known[j];
          const sub=ok?(on?'Подтверждает ответ':'Другая запись'):j===0?'Запись убрана из выдачи':'Пока нет подтверждения';
          return `<div class="ai-entry ${on?'on':''} ${ok?'':'off'}"><time>${ok?t:'—'}</time><span>${titles[j]}<small>${sub}</small></span><b>${ok?v+' мин':'—'}</b></div>`;
        }).join('');
        const value=entries[i][1],msg=known[i]?['При отправке показали '+value+' мин.','Подтверждённое время поездки — '+value+' мин.','Повторный расчёт дал '+value+' мин. Это результат для инженера.'][i]:
          ['Нужен журнал показов. По другим числам первоначальный срок не восстановить.','Отметка ещё не пришла. Нельзя заключить, что курьер до сих пор в пути.','Нет результата проверки. Показанный срок его не заменяет.'][i];
        return [`<div class="ai-log-head"><span>Заказ № ${s.order}</span><span>Доступно к ${s.now}</span></div><div class="ai-log">${list}</div>`,msg,'№ '+s.order+', '+s.now+'. '+titles[i]+'. Показ '+(known[0]?'доступен.':'скрыт.')];
      });
  }
  function test(box){
    const choices=['«Мы обещали 44 минуты. Вы получили посылку на две минуты раньше».','«При отправке показали 29 минут. Дорога заняла 42 минуты. Курьер виноват в опоздании».','«Вам показали 29 минут. Поездка заняла 42 минуты, на 13 минут дольше».'];
    const reply=['Первое расхождение уже в первой фразе. Число 44 взято из расчёта после восстановления карты. Сравнение с ним не отвечает на вопрос о показе.','Первые два числа верны. Последняя фраза приписывает курьеру вину. Из имеющихся записей нельзя установить, по какой причине поездка заняла 42 минуты.','Обе величины подтверждены. Разница 42 − 29 = 13 минут посчитана от первоначального срока. Причину задержки автор не приписывает.'];
    return panel(box,'Редактор ответа','Сейчас 12:05. Выберите реплику для покупателя по заказу № 1313 и нажмите на неё. Какие слова можно подтвердить по журналу?',
      '<div class="ai-letters">'+row('pick','Черновик',choices.map((v,i)=>[i,v]))+'</div>',{pick:'-1'},s=>{
        const i=+s.pick;
        return [i<0?'':`<div class="ai-log-head"><span>Показ  ·  29 мин</span><span>Вручение  ·  42 мин</span><span>Расчёт  ·  44 мин</span></div>`,i<0?'Выберите реплику для проверки.':reply[i],choices[i]||''];
      });
  }

  window.PAGE = {
    ...{"id":"ai-1-1","short":"AI · 1.1","title":"Что обещали покупателю","where":"модуль «AI-инженерия», тема 01 «Что помощник знает о заказе», урок 1.1","aiData":"история двух учебных заказов № 1313 и 1314, значения на экране, отметки о вручении и контрольные расчёты"},
    scene: { parts:[{"n":"01","name":"Обращение","s":[0,1]},{"n":"02","name":"Доставка","s":[2,3]},{"n":"03","name":"Проверка","s":[4,5]},{"n":"04","name":"Ответ","s":[6,7]}], steps:[{"title":"Покупатель помнит полчаса","body":"<p>У&nbsp;оператора три числа по&nbsp;заказу №&nbsp;1313. Сначала восстановим, какое из&nbsp;них покупатель видел при&nbsp;отправке.<\/p>","dur":5600},{"title":"На экране 29 минут","body":"<p>В&nbsp;11:15 карта не&nbsp;успела ответить. Приложение показало запасной срок. В&nbsp;журнале сохранилась эта запись.<\/p>","dur":5600},{"title":"Посылка у покупателя","body":"<p>В&nbsp;11:57 курьер вручил заказ. С&nbsp;момента отправки прошло 42&nbsp;минуты. Поддержка ещё не&nbsp;получила отметку.<\/p>","dur":5600},{"title":"Подтверждение пришло","body":"<p>В&nbsp;12:00 запись появилась у&nbsp;оператора. Теперь можно сверить длительность поездки с&nbsp;первоначальным обещанием.<\/p>","dur":5600},{"title":"Маршрут восстановлен","body":"<p>В&nbsp;нашем упражнении в&nbsp;12:05 инженер повторил запрос. С&nbsp;исправной картой получились 44&nbsp;минуты.<\/p>","dur":5600},{"title":"Что значит «показали»","body":"<p>Повторный расчёт сделан позже. Он объясняет, что приложение могло бы показать, если бы успела карта. Покупатель спрашивал про первый экран.<\/p>","dur":5600},{"title":"Разница в 13 минут","body":"<p>Поездка заняла 42&nbsp;минуты. При&nbsp;отправке обещали 29. Вычитаем обещанный срок из&nbsp;фактического.<\/p>","dur":5600},{"title":"Две записи для ответа","body":"<p>Срок на&nbsp;экране проверяем по&nbsp;журналу показов. Время в&nbsp;пути берём из&nbsp;отметки о&nbsp;вручении. Проверочный прогноз пригодится инженеру.<\/p>","dur":5600}], info:"Что обещали покупателю", legend:'', hud:[], aiNote:"история двух учебных заказов № 1313 и 1314, значения на экране, отметки о вручении и контрольные расчёты", mount:mount },
    widgets:{ lab, test },
    code:{"demo":{"title":"Какие значения уже можно подтвердить","badge":"Python 3.11","lang":"python","code":"import csv\n\ndef find(order, kind, now):\n    with open(\"events.csv\", encoding=\"utf-8\") as file:\n        rows = [r for r in csv.DictReader(file)\n                if r[\"order\"] == order\n                and r[\"kind\"] == kind\n                and r[\"known\"] <= now]\n    if not rows:\n        return \"нет подтверждения\"\n    if len(rows) > 1:\n        return \"проверить записи\"\n    return int(rows[0][\"minutes\"])\n\nfor now in (\"11:58\", \"12:00\", \"12:05\"):\n    print(now, find(\"1313\", \"shown\", now),\n          find(\"1313\", \"actual\", now))","out":"11:58 29 нет подтверждения\n12:00 29 42\n12:05 29 42"}},
    questions:{
    q1: {"sec":"method","q":"В 12:05 запись о показе недоступна. Покупатель просит напомнить первоначальный срок. Что ответить?","opts":[["«Вам показали 44 минуты по расчёту с картой»"],["«Пока не удалось подтвердить, что вы видели»",1],["«Вам показали 42 минуты, как и вышло»"]],"why":"44 минуты получились при повторном расчёте, а 42 минуты заняла поездка. Для ответа нужен журнал показов."},
    q2: {"sec":"check","q":"Почему при отправке заказа № 1313 приложение выбрало 29 минут?","opts":[["Карта не успела прислать маршрут",1],["Курьер указал такой срок при выезде"],["Карта вернула этот прогноз вовремя"]],"why":"К 120-й миллисекунде маршрут ещё не пришёл. Приложение использовало запасную оценку. Поездка заняла 42 минуты, а повторный расчёт дал 44."},
    q3: {"sec":"check","q":"В 11:58 оператор не видит отметки о вручении. Что он может утверждать по журналу?","opts":[["Курьер ещё не доехал до покупателя"],["Курьер уже отметил вручение"],["Оператор ещё не получил подтверждение",1]],"why":"Покупатель получил заказ в 11:57. Отметка появилась у поддержки в полдень. Само отсутствие записи не говорит о местонахождении заказа."},
    q4: {"sec":"check","q":"По одному заказу нашлись две записи о показе. Почему функция просит проверить их?","opts":[["Надо сравнить оба срока со временем в пути"],["Нужно установить, какой показ был первым",1],["Нужно вычислить средний срок"]],"why":"Если строки дублируют друг друга, срок один. Если экран обновился, для ответа нужен срок именно при отправке. Среднее и сравнение с поездкой не помогут выбрать первый показ.","code":"if len(rows) > 1:\n    return \"проверить записи\"","lang":"python"},
    q5: {"sec":"check","q":"По заказу известны один срок на экране и время вручения. На какой вопрос программа ответит по этим данным и готовому шаблону?","opts":[["«Сколько минут мне показали при отправке?»",1],["«Из-за чего посылка приехала позже срока?»"],["«Кто отвечал за расчёт маршрута?»"]],"why":"Срок можно подставить в шаблон из журнала показов. Записи о показе и вручении не объясняют причину задержки и не указывают ответственного."}
    },
    glossary:{"t1":{"t":"Языковая модель","en":"language model","d":"Модель, которая оценивает возможные продолжения текста. Здесь она помогает сформулировать ответ по предоставленным сведениям."},"t2":{"t":"Контекст","en":"context","d":"Сведения, доступные модели в текущем запросе. Сюда могут входить вопрос, правила и записи, которые нашла программа."},"t3":{"t":"Журнал показов","en":"display log","d":"Записи о том, какое значение приложение действительно показало пользователю и когда это произошло."},"t4":{"t":"Контрольный расчёт","en":"replay","d":"Повтор вычисления в заданных условиях. Его результат помогает проверить работу системы, но сам по себе не доказывает, что пользователь видел на экране."},"t5":{"t":"Источник","en":"source","d":"Запись или документ, по которому можно проверить конкретное утверждение."},"t6":{"t":"Время поступления","en":"availability time","d":"Момент, когда запись стала доступна системе, из которой мы берём сведения для ответа."}},
    materials:[["example.py","Проверка из урока"],["events.csv","Сведения о двух заказах из ML 15.3. Моменты повторных расчётов 12:05 и 12:12 назначены для урока"],["practice.md","Условие и данные для проверки"],["solution.py","Решение самостоятельной работы с пояснением"],["ai-1-1-delivery-evidence.md","Текст урока с заданиями в формате Markdown"]],
    prompts:[["Подсказка к сверке","Я путаю время события и время поступления. Задайте мне один вопрос про заказ № 1314 в 12:06. Не называйте итог."],["Проверить объяснение","Я пришлю ответ оператору. Разберите его по утверждениям. Покажите, какую строку стоит запросить для каждого из них."]]
  };
})();
