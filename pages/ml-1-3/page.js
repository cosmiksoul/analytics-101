(function () {
"use strict";
const mint='#63e8ce', gold='#ffbc76', faint='#34435c';
const txt=(x,y,label,cls='',anchor='start')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+label+'</text>';
const line=(x,y,x2,y2,c=faint,w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'" stroke-linecap="round"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const svg=(body,name)=>'<svg viewBox="0 0 370 388" role="img" aria-label="'+name+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const num=n=>String(+n.toFixed(2)).replace('.',',');
function canvas(root, api, draw){
  let last='';
  return {render(k,p){
    const t=api.reduced()?1:Math.min(1,p*2.7), f=Math.round(t*55),key=k+':'+f;
    if(last===key)return;
    last=key;
    draw(k,1-(1-f/55)**3);
  }};
}
function start(box,title,hint,body){
  box.innerHTML='<div class="block-hd"><span class="t"><i>Практикум</i>'+title+'</span><button class="btn ghost small" data-reset>Сбросить</button></div><div class="work"><p class="hint">'+hint+'</p>'+body+'<div class="outcome" role="status"></div></div>';
  return s=>box.querySelector(s);
}

const historyRows=[[4.8,46],[1.8,21],[5.1,40],[2.8,28],[3,34],[2.1,41]];
const testRows=[[2.6,32],[3.4,30],[1.9,27],[4.1,43]];
function errors([km,y]){return [Math.abs(y-29),Math.abs(y-(km<3?22:38))]}
function mount(root,api){
  root.innerHTML=svg('<g id="dates"></g><g id="race"></g><g id="scores"></g>','График смен и парное сравнение ошибок двух прогнозов в минутах');
  const get=id=>root.querySelector('#'+id);
  let prev=-1;
  return canvas(root,api,(k,p)=>{
    const count=k<3?0:k<4?1:6;
    if(prev!==k){
      prev=k;
      let bars='';
      for(let j=0;j<20;j++){
        const c=j<10?'#9799f5':j<10+count?mint:j<16?'#407977':'#303b52';
        bars+='<rect x="'+(10+j*17.6)+'" y="46" width="13.8" height="24" rx="3" fill="'+c+'"/>';
      }
      get('dates').innerHTML=txt(10,30,'3–4 марта','label')+txt(186,30,'5 марта','label')+txt(356,30,'6 марта','label','end')+bars+txt(10,91,'10 · обучение','tiny')+txt(186,91,'6 · выбор','tiny')+txt(357,91,'4 · тест','tiny','end');
      const lower=['Начнём с истории','По пути до 3 км · 22 мин, иначе 38','Две оценки · ответа пока нет','Выигрыш на первом рейсе · 9 минут','Сравним величину каждого промаха','В сумме 54 и 40 минут','При ничьей оставляем 29 минут','Ответы откроются в практикуме'][k];
      const title=k===0?'20 заказов':k===1?'29 или 22 / 38':k===2?'Заказ № 417':k===3?'17 против 8':k===4?'4 выигрыша из 6':k===5?'9 против 6,67':k===6?'Две медианы':'Тест впереди';
      get('scores').innerHTML=line(11,305,359,305)+txt(185,345,title,'big hi','middle')+txt(185,376,lower,'label','middle');
    }
    let h='';
    if(k<2){
      const samples=[18,32,24,42,20,60,26,34,22,38];
      h=txt(12,126,'Первые десять поездок · мин','label')+line(10,274,358,274);
      samples.forEach((v,j)=>{
        const x=26+j*35,y=274-v*1.95*(k?1:p);
        h+=line(x,270,x,y,'#9799f5',12)+txt(x,y-13,v,'tiny','middle');
      });
      if(k) h+=line(10,217,358,217,gold,2,'4 5');
    }else if(k===2){
      h=txt(185,135,'МАРШРУТ 4,8 КМ','tiny','middle');
      [29,38].forEach((v,j)=>{
        const y=188+j*63,c=j?mint:gold;
        h+=txt(12,y-11,j?'Две медианы':'Правило магазина','label')+line(14,y,350,y,faint,4)+line(14,y,14+v*6.8*p,y,c,6)+txt(353,y-11,v+' мин',j?'hi':'lo','end');
      });
    }else{
      h=txt(9,124,'№','tiny')+txt(73,124,'29 мин','lo label')+txt(353,124,'22 / 38 мин','hi label','end')+line(197,134,197,293,faint);
      historyRows.forEach((row,i)=>{
        const [a,b]=errors(row),c=140+i*27+5;
        h+=txt(9,c+5,417+i,'tiny');
        if(i>=count){h+=line(68,c,349,c,'#34405a',1,'4 6');return}
        const t=(k===3||k===4&&i>0)?p:1,w=a*6*t,z=b*6*t;
        h+=line(192,c,192-w,c,gold,8)+line(202,c,202+z,c,mint,8)+txt(181-w,c+5,a,'ml-num lo','end')+txt(213+z,c+5,b,'ml-num hi');
      });
    }
    get('race').innerHTML=h;
  });
}
function lab(box){
  const $=start(box,'Решение на следующую смену','Сравните величину промахов 5 марта. Проверьте ближние и дальние адреса отдельно. Запишите решение по всей смене, затем откройте следующую.',
  '<div class="tools" role="group" aria-label="Маршруты"><button class="btn ghost small" data-filter="0">Все</button><button class="btn ghost small" data-filter="1">До 3 км</button><button class="btn ghost small" data-filter="2">От 3 км</button></div>'+
  '<div class="compare"></div><p class="key">Для пробного запуска нужны две победы подряд по MAE на всей смене. Ничья сохраняет правило магазина.</p>'+
  '<div class="decision"><label><input name="plan" type="radio" value="base"> Оставлю 29 минут</label><label><input name="plan" type="radio" value="model"> Предложу две медианы</label></div>'+
  '<button class="btn accent small taskbtn" data-open disabled>Открыть 6 марта</button>');
  const out=$('.outcome');
  let phase=0,filter=0;
  function show(){
    let rows=phase?testRows:historyRows, body='',n=0,a=0,b=0;
    rows.forEach((r,i)=>{
      if(filter===1&&r[0]>=3||filter===2&&r[0]<3)return;
      const [x,y]=errors(r);n++;a+=x;b+=y;
      body+='<div class="duo"><span>'+(i+(phase?423:417))+'<small>'+num(r[0])+' км</small></span><span class="meter old" style="--w:'+x*5+'%">'+x+'</span><span class="meter fresh" style="--w:'+y*5+'%">'+y+'</span></div>';
    });
    box.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.filter===filter)));
    $('.compare').innerHTML='<div class="ml-label">'+(phase?'6 марта · тест':'5 марта · выбор')+' · промахи в минутах</div><div class="duo key"><span>Заказ</span><span>29 мин</span><span>22 / 38 мин</span></div>'+body+
      '<div class="duo avg"><span>MAE</span><span>'+num(a/n)+'</span><span>'+num(b/n)+'</span></div>';
    const sel=$('input:checked');
    $('[data-open]').disabled=!!phase||!sel||!!filter;
    $('[data-open]').textContent=phase?'6 марта открыто':'Открыть 6 марта';
    box.querySelectorAll('input').forEach(el=>el.disabled=!!phase);
    out.className='outcome';
    const result=a===b?'Ничья.':(b<a?'Меньше ошибка у двух медиан.':'Точнее правило магазина.');
    if(phase){
      out.textContent=(filter?'В выбранной группе '+result+' ':'')+(sel.value==='base'?'Вы оставили 29 минут. ':'Вы предложили две медианы. ')+
        'На всей контрольной смене прежняя схема точнее, 5 минут против 7. Второй победы нет. Оставляем 29 минут. Повторный просмотр тех же ответов уже не будет независимым тестом.';
    }else{
      out.textContent=result+' '+(filter?'Для решения вернитесь к результату по всей смене.':sel?'Решение записано. Теперь можно открыть следующую смену.':'Какую схему вы бы выбрали?');
    }
  }
  box.onchange=show;
  box.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-filter')) filter=+b.dataset.filter;
    if(b.hasAttribute('data-open')&&$('input:checked')&&!filter){phase=1;filter=0}
    if(b.hasAttribute('data-reset')){phase=filter=0;box.querySelectorAll('input').forEach(e=>e.checked=false)}
    show();
  };
  show();
  return {describe:()=>$('.compare').innerText+' '+out.textContent};
}

window.PAGE = {
  id: "ml-1-3",
  short: "ML-01",
  title: "Как проверить прогноз на новых заказах",
  where: "модуль ML, тема 01 «Первый прогноз доставки», урок 1.3",
  aiData: "На поездках за первые два дня новая модель ошибается в среднем на 4,8 минуты. У прежнего правила ошибка вдвое больше. Диспетчер готов показать новый прогноз покупателям, но мы просим его подождать ещё две смены. Зачем нужны обе?",
  code: {
  "demo1": {
    "title": "Два прогноза для одной смены",
    "lang": "python",
    "code": "def errors(rows):\n    base, model = [], []\n    for km, minutes in rows:\n        guess = 22 if km < 3 else 38\n        base.append(abs(minutes - 29))\n        model.append(abs(minutes - guess))\n    return base, model\n\nevening = [(4.8, 46), (1.8, 21), (5.1, 40),\n           (2.8, 28), (3.0, 34), (2.1, 41)]\nfor loss in errors(evening):\n    print(loss, \"MAE =\", round(sum(loss) / len(loss), 2))",
    "badge": "Python 3.11",
    "note": "Числа 22, 38 и 29 вычислены только по заказам № 407–416.",
    "out": "[17, 8, 11, 1, 5, 12] MAE = 9.0\n[8, 1, 2, 6, 4, 19] MAE = 6.67"
  },
  "demo2": {
    "title": "Контрольный период",
    "lang": "python",
    "code": "from statistics import mean\n\nrows = [(2.6, 32), (3.4, 30), (1.9, 27), (4.1, 43)]\nbase = [abs(y - 29) for km, y in rows]\nmodel = [abs(y - (22 if km < 3 else 38)) for km, y in rows]\nprint(\"По заказам:\", base, model)\nprint(\"MAE:\", mean(base), mean(model))\nprint(\"Заменить правило:\", mean(model) < mean(base))",
    "badge": "Python 3.11",
    "note": "Строгое неравенство отражает условие магазина. При равной ошибке прежнее правило остаётся в силе.",
    "out": "По заказам: [3, 1, 2, 14] [10, 8, 5, 5]\nMAE: 5 7\nЗаменить правило: False"
  }
},
  materials: [
  [
    "deliveries.csv",
    "Двадцать поездок в порядке отправления"
  ],
  [
    "new.csv",
    "Дополнительная смена для проверки двух условий"
  ],
  [
    "example1.py",
    "Два прогноза для одной смены"
  ],
  [
    "example2.py",
    "Контрольный период"
  ],
  [
    "practice.md",
    "Задание на новых данных"
  ],
  [
    "solution.py",
    "Решение с пояснением"
  ],
  [
    "ml-1-3-unseen-orders.md",
    "Текст урока в Markdown"
  ]
],
  glossary: {
  "general": {
    "t": "Обобщение",
    "en": "generalization",
    "d": "Способность применять выученное правило к новым наблюдениям в интересующих нас условиях."
  },
  "train": {
    "t": "Обучающая выборка",
    "en": "training set",
    "d": "Примеры, по которым алгоритм находит параметры модели. Здесь по ним посчитали три медианы."
  },
  "val": {
    "t": "Валидационная выборка",
    "en": "validation set",
    "d": "Набор для рабочего сравнения и выбора кандидата. Изменения по итогам сравнения могут подстроиться под эти ответы."
  },
  "test": {
    "t": "Тестовая выборка",
    "en": "test set",
    "d": "Отложенные примеры для оценки уже выбранного решения. Их ответы берегут до завершения выбора."
  }
},
  prompts: [
  [
    "Подготовка протокола",
    "Предложи мне три последовательные смены. Дай сначала только историю и рабочую проверку. Попроси заранее записать критерий, прежде чем раскрыть контрольные ответы."
  ],
  [
    "Разбор решения",
    "Прочитай мою записку диспетчеру и найди в ней выводы, для которых примеров пока мало. Не переписывай её за меня."
  ]
],
  scene: {parts: [{"n": "01", "name": "История", "s": [0, 1]}, {"n": "02", "name": "Смена", "s": [2, 3]}, {"n": "03", "name": "Сравнение", "s": [4, 5]}, {"n": "04", "name": "Решение", "s": [6, 7]}],
    steps: [
  {
    "title": "Двадцать поездок",
    "body": "<p>Разложим доставки на&nbsp;полосе времени. Первые десять завершены до&nbsp;начала новой смены. Шесть следующих нужны для&nbsp;выбора. У&nbsp;последних четырёх пока закроем ответы.</p>",
    "dur": 7584
  },
  {
    "title": "Запишем три числа",
    "body": "<p>На&nbsp;двух днях истории получили 29&nbsp;минут для&nbsp;всех и&nbsp;22 или 38 для&nbsp;двух групп. Эти числа остаются прежними на&nbsp;каждой следующей поездке.</p>",
    "dur": 6336
  },
  {
    "title": "Заказ № 417",
    "body": "<p>У&nbsp;заказа №&nbsp;417 маршрут 4,8&nbsp;км. Запишем два прогноза, 29 и&nbsp;38&nbsp;минут. Фактического времени в&nbsp;момент отправки мы не&nbsp;знаем.</p>",
    "dur": 6000
  },
  {
    "title": "Поездка заняла 46 минут",
    "body": "<p>У&nbsp;первого прогноза ошибка равна 17&nbsp;минутам. У&nbsp;второго она на&nbsp;девять минут меньше. Так выглядит сравнение по&nbsp;одной паре ответов.</p>",
    "dur": 6096
  },
  {
    "title": "Два проигрыша за вечер",
    "body": "<p>Для&nbsp;заказов №&nbsp;420 и&nbsp;422 прежнее правило точнее. На&nbsp;остальных четырёх рейсах точнее две медианы. Чтобы понять общий результат, учтём размеры промахов.</p>",
    "dur": 7152
  },
  {
    "title": "Шесть пар ошибок",
    "body": "<p>У&nbsp;прежнего правила в&nbsp;сумме 54&nbsp;минуты ошибки. У&nbsp;новой модели 40. После деления на&nbsp;шесть поездок получаем 9 и&nbsp;примерно 6,67&nbsp;минуты.</p>",
    "dur": 6192
  },
  {
    "title": "Условие проверки",
    "body": "<p>До&nbsp;проверки запишем условие пробного запуска. Средняя ошибка новой модели должна снова оказаться меньше. При&nbsp;равенстве оставим прежнее правило.</p>",
    "dur": 7872
  },
  {
    "title": "Последняя смена закрыта",
    "body": "<p>У&nbsp;четырёх заказов уже можно записать прогнозы. Фактическое время откроем в&nbsp;практикуме. Подумайте, какой результат заставит вас оставить прежнее правило.</p>",
    "dur": 7296
  }
],
    aiNote: "Партии заказов открываются по очереди. Результаты двух правил меняются местами.", mount },
  widgets: {lab},
  questions: {
    q1: {"sec": "method", "q": "У заказа № 422 новая модель ошиблась на 19 минут, прежняя — меньше. Может ли MAE новой модели за смену оказаться ниже?", "opts": [["Нет, MAE определяет самый крупный промах"], ["Да, если выигрыш на других рейсах больше", 1], ["Да, при расчёте MAE крайние ошибки отбрасывают"]], "why": "В MAE входят все наблюдения. Большой промах вносит свой вклад в сумму и может быть перевешен несколькими улучшениями. Максимум и среднее отвечают на разные вопросы."},
    q2: {"sec": "check", "q": "В какой момент для сравнения двух правил понадобится фактическое время поездки № 417?", "opts": [["При подборе медиан на прошлых рейсах"], ["При выборе группы по маршруту"], ["При подсчёте ошибок после вручения", 1]], "why": "К отправке уже известны прогнозы и длина пути. Для подсчёта их промахов нужен факт, который появится после вручения."},
    q3: {"sec": "check", "q": "Правила настроили по прошлым рейсам. Что проверим, если отложим для сравнения целую следующую смену?", "opts": [["Как правила сработают на будущих рейсах", 1], ["Как правила сработают у новых курьеров"], ["Как правила сработают в незнакомых районах"]], "why": "Поездки следующей смены идут после всех обучающих примеров. Чтобы проверить новых курьеров или районы, нужно ещё убедиться, что их не было в обучении."},
    q4: {"sec": "check", "q": "По четырём заказам 6 марта выбрали новую границу 3,5 км. Что покажет повторный расчёт MAE на тех же заказах?", "opts": [["Независимую оценку для новой границы"], ["MAE на тех же четырёх заказах, по которым выбирали границу", 1], ["Ошибку на новых заказах смены"]], "why": "Ответы этих четырёх заказов уже повлияли на выбор границы. Для независимой оценки придётся взять другие заказы, например за следующую смену."},
    q5: {"sec": "check", "q": "Что напечатает программа при равенстве двух средних?", "opts": [["True"], ["0"], ["False", 1]], "why": "Оператор < проверяет строгое улучшение и возвращает логическое значение. В случае ничьей предложение не прошло оговорённый критерий.", "code": "old, new = 7.0, 7.0\nprint(new < old)", "lang": "python"},
    q6: {"sec": "check", "q": "Договорились менять правило, только если MAE снизится на проверке. На четырёх новых заказах у магазина MAE равна 5 минутам, у двух медиан — 7. Что решаем?", "opts": [["Оставляем правило магазина по итогам проверки", 1], ["Берём две медианы по итогам предыдущей смены"], ["Объединяем обе смены и заново выбираем правило"]], "why": "На отложенных заказах 7 минут больше 5, так что условие замены не выполнено. Четыре заказа ещё мало говорят о других сменах. Продолжим сравнивать оба прогноза на одних и тех же рейсах."}
  }
};
})();
