(() => {
  const escapeText = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('`','');
  const frames = [["Файл чеков", "Прочитаем максимум три записи за раз. За семью чеками стоят повторные клиенты.", "7 чеков", "Лимит 3", "3 + 3 + 1", "3 порции"], ["Первая порция", "Последний клиент совпал с первым. Для среднего нужны все три суммы, для списка покупателей хватит двух номеров.", "3, 1, 3", "120 + 240 + 60", "420 ₽ за 3 чека", "Ключи 1, 3"], ["Дальнейшие покупки", "Вторая порция содержит три разных номера. У третьей только один чек.", "2, 4, 1 и 2", "540 + 300", "840 ₽ за 4 чека", "Ключи 1, 2, 4 и 2"], ["Считаем среднее", "Сначала сложим суммы и количества. Последний чек войдёт один раз, как и каждый из остальных.", "420 + 540 + 300", "Делим на 7", "180 ₽", "7 покупок"], ["Три файла", "В каждой части ключи по отдельности уже уникальны. При сложении длин получается слишком много покупателей.", "1, 3 и 1, 2, 4 и 2", "2 + 3 + 1", "6 номеров", "Есть повторы"], ["Начало слияния", "Сравним первые числа во всех файлах и выпишем наименьшее. Теперь сдвинемся на одну строку только в том файле, откуда взяли число.", "1, 1, 2", "Берём первую 1", "3, 1, 2", "Следом снова 1"], ["Общий порядок", "При числовой сортировке повторные номера стоят рядом. Это позволяет выделять группы на ходу.", "3 файла", "Слияние", "1, 1, 2, 2, 3, 4", "6 значений"], ["Подсчёт групп", "Каждая серия равных номеров увеличивает счётчик один раз. Покупки клиента 3 уже объединили внутри первой порции.", "1 1, 2 2, 3, 4", "Считаем серии", "Клиенты 1–4", "4 покупателя"]];
  const experiment = ["Что меняет размер порции", "Сравните число временных файлов и наибольшее число разных ключей внутри одной порции. Лимит исходной задачи составляет три чека.", ["Показатель", "Значение", "Предел"], [["По 2", [["Чеков в порции", "2", "3"], ["Ключей до", "2", "3"], ["Файлов", "4", "16"]], "180 ₽ и 4 клиента", "Потребовалось открыть четыре файла. Меньшая порция не уменьшила число клиентов."], ["По 3", [["Чеков в порции", "3", "3"], ["Ключей до", "3", "3"], ["Файлов", "3", "16"]], "180 ₽ и 4 клиента", "Обеим границам рабочей порции соответствует вторая тройка покупок."], ["По 4", [["Чеков в порции", "4", "3"], ["Ключей до", "3", "3"], ["Файлов", "2", "16"]], "Нарушен лимит чеков", "Ответ по-прежнему 180 ₽ и четыре клиента. Для такого опыта пришлось разрешить четвёртый чек."], ["Все разные", [["Чеков в порции", "3", "3"], ["Ключей до", "3", "3"], ["Файлов", "3", "16"]], "180 ₽ и 7 клиентов", "В каждом чеке теперь новый клиент. Пик числа ключей внутри одной порции остался равным трём, общий счётчик вырос."]]];
  const parts = [{"n": "01", "name": "Порции", "s": [0, 1]}, {"n": "02", "name": "Суммы", "s": [2, 3]}, {"n": "03", "name": "Ключи", "s": [4, 5]}, {"n": "04", "name": "Слияние", "s": [6, 7]}];
function mount(root) {
  return window.deScene(root, frames, (k, f, {mint, blue, violet, gold, navy, each, box, dot, txt, appear, track, bars}) => {
    const merge=k>=4;
    if(k===4) return bars([['Часть 1',2,blue],['Часть 2',3,violet],['Часть 3',1,gold]],3);
    return each(merge?[[1,3],[1,2,4],[2]]:[[3,1,3],[2,4,1],[2]],(ids,i)=>{
      const c=[blue,violet,gold][i], x=70+i*130;
      return txt(x,29,'Часть '+(i+1),16,c)+box(x-57,49,114,56,c,c+'12',8)+
        each(ids,(v,j)=>appear(txt(x+(j-(ids.length-1)/2)*34,77,v,21,c),.09*j))+
        (merge?track('M'+x+' 105L200 158',c,i*.1):
          appear(txt(x,156,!k||k===1&&i?'—':[420,540,300][i]+' ₽',18,c)));
    })+(merge?each(k===7?[1,2,3,4]:k===5?[1]:[1,1,2,2,3,4],(v,i)=>{
        const x=(k===7?110:k===5?200:50)+60*i;
        return appear(dot(x,211,21,mint,navy)+txt(x,211,v,20,mint),i*.08);
      }):txt(200,222,k===3?'1 260 ÷ 7 = 180 ₽':'7 чеков',21,mint));
  });
}

// Две независимо выбираемые поставки. Изменения выделяются только в соответствующих ячейках.
function lab(box) {
  const [heading,hint,columns,variants]=experiment;
  const esc=escapeText;
  let chosen=0, compare=false, previous=0, hide=false;
  const buttons=variants.map(([title],i)=>'<button type="button" data-case="'+i+'">'+esc(title)+'</button>').join('');
  box.innerHTML='<div class="block-hd"><span class="t">'+esc(heading)+' <i>интерактив</i></span><button class="btn ghost small" type="button" data-reset>Сбросить</button></div>'+
    '<p class="hint">'+esc(hint)+'</p><div class="tabs" role="group" aria-label="Выбор варианта">'+buttons+'</div>'+
    '<div class="flow-tools"><button type="button" class="btn ghost small" data-pair aria-pressed="false">Сравнить два варианта</button>'+
    '<button type="button" class="btn ghost small" data-blind aria-pressed="false">Скрыть итог</button></div>'+
    '<div class="flow-before" hidden><label>Сравнить с <select aria-label="Второй вариант"></select></label><span>Подсвечены отличия по строкам</span></div>'+
    '<div class="flow-tables"></div><div class="status" aria-live="polite"></div>';
  const find=s=>box.querySelector(s);
  function table(index,second) {
    const [name,rows,summary]=variants[index];
    const base=variants[previous][1];
    const list=rows.map((row,i)=>'<tr>'+row.map((value,j)=>{
      const byKey=base.filter(x=>String(x[0])===String(row[0]));
      const ref=byKey.length===1 && rows.filter(x=>String(x[0])===String(row[0])).length===1 ? byKey[0] : base[i];
      const changed=compare && !second && String((ref||[])[j])!==String(value);
      return '<td'+(changed?' class="flow-changed"':'')+'>'+esc(value)+'</td>';
    }).join('')+'</tr>').join('');
    return '<div class="flow-tab"><div class="flow-tabtitle">'+esc(name)+'</div>'+
      '<table><thead><tr>'+columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+list+'</tbody></table>'+
      '<div class="flow-answer">'+(hide?'Итог скрыт':esc(summary))+'</div></div>';
  }
  function update(){
    box.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.case===chosen));
    find('[data-pair]').setAttribute('aria-pressed',compare);
    find('[data-pair]').textContent=compare?'Оставить один вариант':'Сравнить два варианта';
    find('[data-blind]').setAttribute('aria-pressed',hide);
    find('[data-blind]').textContent=hide?'Показать итог':'Скрыть итог';
    find('.flow-before').hidden=!compare;
    find('select').innerHTML=variants.map(([title],i)=>i===chosen?'':'<option value="'+i+'" '+(previous===i?'selected':'')+'>'+esc(title)+'</option>').join('');
    find('.flow-tables').classList.toggle('flow-pair',compare);
    find('.flow-tables').innerHTML=(compare?table(previous,true):'')+table(chosen,false);
    find('.status').innerHTML=hide?'Предскажите результат и откройте итог.':
      (compare?'<div><b>'+esc(variants[previous][0])+'</b> · '+esc(variants[previous][3])+'</div>':'')+
      '<div>'+(compare?'<b>'+esc(variants[chosen][0])+'</b> · ':'')+esc(variants[chosen][3])+'</div>';
  }
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.case!==undefined) {
      const next=+b.dataset.case;
      if(next!==chosen && (!compare || previous===next))previous=chosen;
      chosen=next;
    }else if(b.hasAttribute('data-reset')) {chosen=0; previous=0; compare=false; hide=false;}
    else if(b.hasAttribute('data-blind')) hide=!hide;
    else if(b.hasAttribute('data-pair')) {
      compare=!compare;
      if(chosen===previous)previous=chosen===0?1:0;
    }else return;
    update();
  });
  find('select').addEventListener('change',e=>{previous=+e.target.value;update()});
  update();
  return {describe:()=>[heading,find('.flow-tables').innerText,find('.status').innerText].join(' · ')};
}
// Вся арифметика опыта находится в workshop.render этой страницы.
const ui = (() => {
  const esc = x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const num = (x,d=0)=>Number(x).toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d}).replaceAll('\xa0','\u202f');
  const paint=x=>'ws-'+(['teal','blue','gold','red','muted'].includes(x)?x:'teal');
  const wrap=(name,rows,fn)=>'<div class="ws-'+name+'">'+rows.map(fn).join('')+'</div>';
  const pair=(a,b)=>'<b>'+esc(a)+'</b><span>'+esc(b)+'</span>';
  return {esc,num,
    code:s=>'<pre class="ws-code"><code>'+esc(s)+'</code></pre>',
    stats:rows=>wrap('stats',rows,([a,b,c])=>'<div class="'+paint(c)+'"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>'),
    flow:rows=>wrap('flow',rows,([a,b,c])=>'<div class="'+paint(c)+'">'+pair(a,b)+'</div>'),
    line:rows=>wrap('line',rows,([a,b,c])=>'<div class="'+paint(c)+'">'+pair(a,b)+'</div>'),
    strip:rows=>wrap('strip',rows,([a,c,b])=>'<span class="'+paint(c)+'" title="'+esc(b)+'">'+esc(a)+'</span>'),
    table:(h,rows,mark=[])=>'<div class="ws-table" tabindex="0"><table><thead><tr>'+h.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(mark.includes(i)?' class="ws-mark"':'')+'>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>',
    bars:(rows,max)=>{
      const ceil=max||Math.max(1,...rows.map(x=>Math.abs(+x[1])));
      return wrap('bars',rows,([a,b,c,d])=>'<div class="'+paint(c)+'"><span>'+esc(a)+'</span><div><i style="width:'+Math.min(100,100*Math.abs(+b)/ceil).toFixed(3)+'%"></i></div><b>'+esc(d??num(b))+'</b></div>');
    },
    stack:rows=>{
      const total=rows.reduce((s,r)=>s+Math.max(+r[1],0),0);
      return wrap('stack',rows,([a,b,c])=>'<i class="'+paint(c)+'" style="width:'+(total>0?Math.max(0,100*b/total):0)+'%" title="'+esc(a)+'"></i>')+wrap('legend',rows,([a,b,c])=>'<span class="'+paint(c)+'">'+esc(a)+' · '+esc(b)+'</span>');
    }
  };
})();

function sandbox(box){
  const controls=workshop.controls, id=key=>'w-'+key;
  const {esc,num}=ui;
  const lookup=s=>box.querySelector(s);
  const state=Object.fromEntries(controls.map(([k,l,x])=>[k,x]));
  const of=k=>controls.find(x=>x[0]===k);
  const format=(c,x)=>num(x,String(c[5]??1).split('.')[1]?.length||0)+(c[6]?' '+c[6]:'');
  function field([key,label,val,a,b,step=1]){
    const title=esc(label), name=id(key);
    if(typeof val==='boolean')return '<label class="ws-choice"><input type="checkbox" data-bind="'+key+'">'+title+'</label>';
    if(Array.isArray(a))return '<fieldset><legend>'+title+'</legend><div class="ws-options">'+a.map(([value,name],i)=>'<button type="button" data-key="'+key+'" data-opt="'+i+'">'+esc(name)+'</button>').join('')+'</div></fieldset>';
    return '<div class="ws-slider"><div><label for="'+name+'">'+title+'</label><output for="'+name+'" data-number="'+key+'"></output></div><input data-bind="'+key+'" id="'+name+'" type="range" min="'+a+'" max="'+b+'" step="'+step+'"></div>';
  }
  box.innerHTML='<div class="block-hd"><span class="t">'+esc(workshop.title)+' <i>практикум</i></span><button type="button" class="btn ghost small" data-initial>Сбросить</button></div><div class="ws-hint">'+esc(workshop.hint)+'</div><div class="ws-grid"><div class="ws-controls">'+controls.map(field).join('')+'</div><div class="ws-display"><div class="ws-canvas"></div><div class="ws-answer" aria-live="polite" aria-atomic="true"><b></b><span></span></div></div></div>';
  let last;
  function redraw(){
    box.querySelectorAll('[data-key]').forEach(btn=>{
      const k=btn.dataset.key;
      btn.setAttribute('aria-pressed',state[k]===of(k)[3][+btn.dataset.opt][0]);
    });
    box.querySelectorAll('[data-bind]').forEach(el=>{
      const k=el.dataset.bind,x=state[k];
      if(el.type==='checkbox')el.checked=x;
      else {
        el.value=x;
        const msg=format(of(k),x);
        el.setAttribute('aria-valuetext',msg);
        lookup('[data-number="'+k+'"]').textContent=msg;
      }
    });
    last=workshop.render({...state},ui);
    lookup('.ws-canvas').innerHTML=last.view;
    lookup('.ws-answer').dataset.tone=last.tone||'ok';
    lookup('.ws-answer b').textContent=last.result;
    lookup('.ws-answer span').textContent=last.why;
  }
  box.addEventListener('input',e=>{
    const el=e.target,k=el.dataset.bind;
    if(!k)return;
    state[k]=el.type==='checkbox'?el.checked:el.valueAsNumber;
    redraw();
  });
  box.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    const key=btn.dataset.key;
    if(btn.hasAttribute('data-initial'))controls.forEach(c=>state[c[0]]=c[2]);
    else if(key)state[key]=of(key)[3][+btn.dataset.opt][0];
    else return;
    redraw();
  });
  redraw();
  return {redraw,describe:()=>[workshop.title,...controls.map(c=>c[1]+' — '+(Array.isArray(c[3])?c[3].find(x=>x[0]===state[c[0]])[1]:typeof c[2]==='boolean'?(state[c[0]]?'да':'нет'):format(c,state[c[0]]))),last.result,last.why].join(' · ')};
}
const workshop = {
  title:'Сколько проходов нужно для семи чеков',
  hint:'Возьмите по одному чеку и разрешите три входных файла. Сколько проходов добавится, если открывать только по два файла?',
  controls:[
    ['n','Чеков в порции',3,1,7,1],
    ['buyers','Разных покупателей',4,1,7,1],
    ['fan','Входных файлов за раз',3,2,7,1]
  ],
  render(v,u){
    const amounts=[120,240,60,300,180,60,300], base=[3,1,3,2,4,1,2];
    const ids=base.map(k=>1+(k-1)%Math.min(v.buyers,4));
    [2,5,6].forEach((i,j)=>{if(v.buyers>=5+j)ids[i]=5+j});
    const uniq=a=>[...new Set(a)].sort((x,y)=>x-y);
    let runs=[], info=[], averages=[];
    for(let i=0;i<7;i+=v.n){
      const x=ids.slice(i,i+v.n), a=amounts.slice(i,i+v.n);
      const keys=uniq(x), total=a.reduce((n,y)=>n+y,0);
      runs.push(keys); averages.push(total/a.length);
      info.push([i+1+(x.length>1?'–'+(i+x.length):''),keys.join(', '),total,u.num(total/a.length,2)]);
    }
    const written=runs.flat().length, steps=[['Файлы',String(runs.length),'blue']];
    while(runs.length>1){
      const next=[];
      for(let i=0;i<runs.length;i+=v.fan)next.push(uniq(runs.slice(i,i+v.fan).flat()));
      runs=next;steps.push(['Проход '+steps.length,String(runs.length),runs.length>1?'gold':'teal']);
    }
    const wrong=averages.reduce((a,b)=>a+b,0)/averages.length, mean=amounts.reduce((a,b)=>a+b,0)/7;
    return {
      result:'Покупателей '+runs[0].length+' · записано ключей '+written+' · проходов '+(steps.length-1),
      why:(v.n>3?'Лимит трёх чеков для этого опыта снят. ':'')+(steps.length===1?'Все ключи в одном файле. ': 'Слияние берёт до '+v.fan+' входов. ')+
         (wrong===mean?'Оба способа усреднения здесь совпали.':'При равных весах порций у неполной порции завышен вес.'),
      view:u.table(['Чеки','Ключи','Сумма','Среднее'],info)+(steps.length>1?u.flow(steps):u.code('Слияние не требуется'))+
         u.stats([['Правильно',u.num(mean,2)+' ₽','teal'],['Среднее средних',u.num(wrong,2)+' ₽',wrong===mean?'teal':'red']])
    };
  },
  tests:[[{},'Покупателей 4 · записано ключей 6 · проходов 1'],[{n:1,fan:2},'проходов 3'],[{n:1,fan:3},'проходов 2'],[{buyers:1},'записано ключей 3'],[{buyers:7,n:7},'Покупателей 7 · записано ключей 7 · проходов 0']]
};
  const questions = {
    q1: {"sec": "idea", "q": "После удаления повторов внутри каждой порции в файлах остались номера клиентов [1, 3], [1, 2, 4] и [2]. Почему при слиянии из шести записей получилось четыре группы?", "opts": [["Два номера есть в нескольких файлах", 1], ["В первом файле дважды записали клиента 3"], ["Списки двух порций совпадают целиком"]], "why": "Клиент 1 есть в первом и втором файлах, клиент 2 — во втором и третьем. После слияния одинаковые номера стоят рядом. Получаем четыре группы по номерам 1, 2, 3 и 4."},
    q2: {"sec": "method", "q": "В первых двух порциях по три чека, в последней один. Средние суммы по порциям — 140, 180 и 300 ₽. Почему простое среднее этих трёх чисел завышает средний чек?", "opts": [["Первую порцию учли с тройным весом"], ["Из расчёта выпали мелкие покупки"], ["Один крупный чек получил вес трёх чеков", 1]], "why": "При простом усреднении каждая порция даёт треть результата. Последний чек должен давать лишь одну седьмую. По всем покупкам получается (420 + 540 + 300) / 7 = 180 ₽."},
    q3: {"sec": "code", "q": "Файлы содержат числовые номера клиентов. Как подготовить их, чтобы merge и groupby в этой строке точно посчитали разных клиентов при любых повторах?", "opts": [["Убрать повторы внутри каждого файла"], ["Упорядочить каждый файл по возрастанию номеров", 1], ["Расположить файлы по их наименьшему номеру"]], "why": "merge сравнивает первые непрочитанные числа и выбирает наименьшее. Если каждый файл отсортирован, одинаковые номера окажутся рядом и groupby соберёт все записи клиента в одну группу.", "code": "unique = sum(1 for _ in groupby(merge(*inputs)))", "lang": "python"},
    q4: {"sec": "method", "q": "Из каждого чека сделали отдельный отсортированный файл и решили слить все файлы за один проход. На что теперь может уйти свободная память?", "opts": [["На буферы множества открытых файлов", 1], ["На список всех уже посчитанных клиентов"], ["На хранение всех чеков для расчёта среднего"]], "why": "При слиянии за один проход все файлы открыты одновременно. Чтобы сократить расход памяти на буферы, можно объединять файлы небольшими группами за несколько проходов."},
    q5: {"sec": "method", "q": "Магазин прислал пустую выгрузку за день и подтвердил, что продаж не было. Что показать в отчёте о среднем чеке?", "opts": [["Средний чек за день составил 0 ₽"], ["Средний чек остался на уровне вчерашнего"], ["Покупок нет, средний чек не определён", 1]], "why": "У пустой выборки число чеков равно нулю, и делить сумму не на что. Нулевое среднее получилось бы, например, при одном чеке на 0 ₽."}
  };
  window.PAGE = {
    id:"de-12-1", short:"DE-12", title:"Как обработать файл по частям", where:"модуль «Дата инженерия», тема 12 «Когда данные не помещаются в память», страница 12.1",
    aiData:"Оставим в рабочей порции максимум три исходных чека. Отдельно разрешим хранить служебные счётчики, до трёх разных ключей текущей порции и читать несколько временных файлов. Ограничение на число чеков удобно проверить вручную. Реальный расход в байтах измерим во втором опыте.",
    scene: {parts, mount, info:"Обработка по частям",
      steps:frames.map(([title,body])=>({title,body:'<p>'+escapeText(body)+'</p>',dur:2500})),
      aiNote:"Допустим, кассир передаёт вам чеки пачками. Для расчёта выручки достаточно прибавлять сумму каждой пачки к общему итогу. Чтобы узнать средний чек, нужно ещё считать покупки. А как узнать число покупателей, если чеки одного и того же человека попались и в первой пачке, и в последней?"},
    widgets:{lab,sandbox}, questions, code:{"example": {"title": "Опыт на учебных данных · example.py", "badge": "проверено · Python 3.11", "lang": "python", "code": "from contextlib import ExitStack\nfrom heapq import merge\nfrom itertools import groupby, islice\nfrom pathlib import Path\nfrom tempfile import TemporaryDirectory\n\n\ndef summary(source, portion, max_runs=16):\n    if portion < 1:\n        raise ValueError(\"Нужен положительный размер порции\")\n    total = count = 0\n    it = iter(source)\n    with TemporaryDirectory() as tmp, ExitStack() as stack:\n        runs = []\n        while chunk := list(islice(it, portion)):\n            if len(runs) == max_runs:\n                raise ValueError(\"Нужен ещё один проход слияния\")\n            count += len(chunk)\n            total += sum(amount for _, amount in chunk)\n            path = Path(tmp) / f\"{len(runs)}.txt\"\n            with path.open(\"w\", encoding=\"ascii\") as out:\n                for buyer in sorted({b for b, _ in chunk}):\n                    print(buyer, file=out)\n            runs.append(path)\n            del chunk\n        inputs = [map(int, stack.enter_context(p.open(encoding=\"ascii\")))\n                  for p in runs]\n        unique = sum(1 for _ in groupby(merge(*inputs)))\n        return total, count, unique, len(runs)\n\n\nif __name__ == \"__main__\":\n    amounts = [120, 240, 60, 300, 180, 60, 300]\n    buyers = [3, 1, 3, 2, 4, 1, 2]\n    for n, ids in [(2, buyers), (3, buyers), (4, buyers), (3, range(1, 8))]:\n        total, count, unique, runs = summary(zip(ids, amounts), n)\n        print(n, \"файлов\", runs, \"среднее\", total / count, \"покупателей\", unique)\n        assert (total, count, unique) == (sum(amounts), 7, len(set(ids)))\n    assert summary([], 3) == (0, 0, 0, 0)", "out": "2 файлов 4 среднее 180.0 покупателей 4\n3 файлов 3 среднее 180.0 покупателей 4\n4 файлов 2 среднее 180.0 покупателей 4\n3 файлов 3 среднее 180.0 покупателей 7"}}, glossary:{"word1": {"t": "Частичный агрегат", "en": "Partial aggregate", "d": "Промежуточный итог, который можно объединить с итогами других частей."}, "word2": {"t": "Внешняя сортировка", "en": "External sort", "d": "Сортировка с временным хранением частей на диске."}, "word3": {"t": "Слияние", "en": "Merge", "d": "Чтение упорядоченных входов с выдачей общего упорядоченного потока."}, "word4": {"t": "Итератор", "en": "Iterator", "d": "Объект, у которого программа по очереди запрашивает следующие элементы."}},
    materials:[["example.py", "Исполняемый пример из урока с проверкой результата"], ["generate.py", "Создаёт временный CSV с 10 000 чеков и сравнивает два размера порций с измерением памяти Python."], ["practice.md", "Задание для самостоятельной работы и решение"], ["de-12-1-chunked-files.md", "Урок с кодом, вопросами и глоссарием в Markdown"]], prompts:[["Проверить решение", "Помоги решить задание по теме «Как обработать файл по частям». Задание — Добавьте восьмой чек на 100 ₽ от клиента 4. При порции из трёх чеков предскажите среднее, число покупателей и содержимое последнего временного файла. Не раскрывай ответ. Сначала попроси меня предсказать результат и обосновать его."], ["Разобрать опыт", "Опирайся на опыт «Что меняет размер порции». Сравни условия «По 2» и «Все разные». Задай мне один вопрос о различии в результате и проверь ответ по материалам."], ["Найти границу метода", "В уроке «Как обработать файл по частям» есть раздел «Что именно ограничивает этот алгоритм». Дай мне новый контрпример на данных магазина. Спроси, что в нём придётся изменить, и дождись ответа."]]
  };
})();
