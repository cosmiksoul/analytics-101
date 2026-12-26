/* Дата инженерия · 1.2 */
(() => {
  const money = n => n.toLocaleString("ru-RU")+" ₽";
  const frames = [
    ["Что ждём от магазина","На 8 марта в реестре три номера. У каждого есть сумма, записанная при создании. Этот список мы получили независимо от очередного файла статусов.","Реестр содержит все три номера.",0,0],
    ["Приходит файл","В полном снимке на начало 12 марта — три строки. Заказы 1068 и 1082 оплачены. Заказ 1017 отменён, но строка с ним должна быть в файле.","Файл содержит и отменённый заказ.",1,0],
    ["Сверяем номера","Для каждого номера из реестра находим одну строку. Повторов и неизвестных номеров нет. Суммы совпадают с реестром, а статусы входят в согласованный список.","Все три строки прошли проверку.",2,0],
    ["Считаем оплаты","Из проверенных строк выбираем только оплаченные. Для 1017 записываем нулевой вклад. Два других заказа дают 4 460 и 2 040 ₽.","Готов результат для записи · 6 500 ₽",2,0],
    ["Публикуем результат","Витрина пока пуста. Запишем в неё день создания, границу среза и итог. Теперь можно открыть отчёт и увидеть, до какого момента учтены изменения.","В витрине появилась одна строка.",3,12],
    ["Тот же файл ещё раз","Повторная поставка проходит проверку, но её дата среза совпадает с сохранённой. Условие обновления оставляет единственную строку за 8 марта без изменений.","Повтор сохранил прежнюю сумму.",3,12],
    ["В файле две строки","При следующей передаче потерялся номер 1017. Складываем только оплаченные заказы и снова получаем 6 500 ₽. По одному итогу такой пропуск не найти.","Сумма сходится. Одной строки нет.",1,12],
    ["Загрузка остановлена","Сравниваем номера с реестром и видим пропуск. Запись в базу не начинаем. Пользователю доступен последний проверенный срез на начало 12 марта.","Нет заказа 1017. Срез не обновлён.",2,12],
    ["Вчерашний файл","Наконец пришёл полный снимок на начало 10 марта. В нём ещё три оплаченных заказа. Он проходит проверку, но его граница раньше той, что хранится в витрине.","10 марта раньше 12 марта.",2,12],
    ["Что увидит аналитик","Из трёх последних попыток одна оказалась повтором, вторая потеряла заказ, третья принесла старые сведения. Итог и его дата сохранились. Отказ нужно передать ответственному.","Сохранён срез на начало 12 марта.",3,12]
  ];
  const registry = {1017:2860,1068:4460,1082:2040};
  const batches = [
    {title:'Полный', cut:12, ids:[1017,1068,1082]},
    {title:'Без 1017', cut:13, ids:[1068,1082]},
    {title:'Дубль 1068', cut:13, ids:[1068,1068,1082]},
    {title:'Старый', cut:10, ids:[1017,1068,1082]},
    {title:'Неверный статус',cut:13,ids:[1017,1068,1082],wrong:true}
  ];
  function inspect(i){
    const batch=batches[i], {ids,cut}=batch;
    const rows=ids.map(id=>({id,rub:registry[id],paid:id!==1017 || cut===10 || batch.wrong}));
    const sum=rows.reduce((v,r)=>v+(r.paid?r.rub:0),0);
    const missing=Object.keys(registry).filter(key=>!ids.includes(+key));
    const dup=ids.find((id,j)=>ids.indexOf(id)!==j);
    return {rows,sum,cut,error:dup?'Дубль '+dup:missing.length?'Нет заказа '+missing.join(', '):''};
  }
  function mount(root) {
    return window.deScene(root, frames, (k, f, {mint, blue, gold, red, ink, dim, rail, navy, each, repeat, path, box, txt, appear, track, mark, fmt}) => {
      const {rows,sum,cut,error}=inspect(k<6||k===9?0:k<8?1:3);
      const saved=f[4], ids=Object.keys(registry).map(Number);
      const paper=(x,w,c)=>path('M'+x+' 15h'+w+'v202'+
        repeat(10,()=> 'l-'+w/20+' -5 -'+w/20+' 5')+'Z',c,1.4,'',navy);
      const file=k?cut+' марта':'Файл';
      const receipts=paper(9,142,blue)+paper(215,176,error?red:k?mint:rail)+
        txt(80,38,'Реестр',19,blue)+txt(303,38,file,19,error?red:k?mint:dim)+
        path('M20 58h120M226 58h154',rail,1.5,'4 4')+
        each(ids,(id,i)=>{
          const y=84+46*i, r=rows.find(row=>row.id===id);
          const c=!k?rail:!r?red:r.paid?mint:gold;
          let s=txt(24,y,id,17,ink,48,'start')+txt(139,y,fmt(registry[id]),16,dim,59,'end');
          if (!k) return s+box(227,y-18,152,36,rail,'none',5,'4 4');
          s+=track('M151 '+y+'H215',c,i*.14);
          if (!r) return s+appear(mark(183,y,false)+box(225,y-18,156,36,red,red+'13',6,'4 4')+
            txt(303,y,'Нет строки',17,red),.24,0,-6);
          const amount=r.paid?money(r.rub):k<3?'Отмена':'0 ₽';
          return s+(k>=2?appear(mark(183,y),.23+i*.14):'')+
            appear(txt(231,y,id,17,ink,48,'start')+txt(375,y,amount,17,c,91,'end'),.16+i*.14,-13,0);
        });
      return {from:'В файле · '+(k?rows.length+' из 3':'—'),to:k>2?'Оплаты · '+money(sum):'Заказы за 8 марта',
        svg:receipts+txt(13,245,'Витрина',17,dim,94,'start')+
          txt(387,245,saved?'Срез на '+saved+' марта  ·  '+money(inspect(0).sum):'Пока пуста',18,saved?mint:dim,270,'end'),
        action:f[2],result:''};
    });
  }
  function lab(box) {
    let idx=0, saved=null, count=0, history=[];
    box.innerHTML='<div class="block-hd"><span class="t">Загрузка за 8 марта <i>интерактив</i></span><button class="btn small ghost" data-reset>Сбросить</button></div>'+
      '<p class="hint">Выберите файл и нажмите «Загрузить». Сохранённую строку можно изменить только более свежим срезом.</p>'+
      '<div class="tabs" role="group" aria-label="Входной файл">'+batches.map((b,i)=>'<button data-file="'+i+'">'+b.title+'</button>').join('')+'</div>'+
      '<div class="de-split"><div class="de-list"></div><div class="de-output"><div class="de-simple"></div><button class="btn accent" data-go>Загрузить</button><div class="de-saved"></div></div></div><div class="status" aria-live="polite"></div><div class="de-trace" hidden><b>Последние пять попыток</b><ol></ol></div>';
    const status=box.querySelector('.status');
    function draw(msg){
      box.querySelectorAll('[data-file]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.file===idx));
      const {rows,cut,sum}=inspect(idx);
      box.querySelector('.de-list').innerHTML='<b>Вход на '+cut+' марта</b>'+rows.map(r=>
        '<div class="de-item"><b>'+r.id+'</b><span>'+(r.paid?'Оплачен':'Отменён')+'</span><strong>'+money(r.rub)+'</strong></div>').join('');
      box.querySelector('.de-simple').innerHTML='Сумма оплат в файле<b>'+money(sum)+'</b>';
      box.querySelector('.de-saved').innerHTML='Витрина за 8 марта<b>'+(saved?money(saved.sum):'Нет записи')+'</b>'+(saved?'Срез на '+saved.cut+' марта · 1 строка':'');
      if(msg){
        history.unshift([count,batches[idx].title,msg.split('.')[0],saved?money(saved.sum)+' · '+saved.cut+'.03':'Нет записи']);
        history.length=Math.min(5,history.length);
      }
      box.querySelector('.de-trace').hidden=!history.length;
      box.querySelector('.de-trace ol').innerHTML=history.map(([k,name,res,val],i)=>'<li class="'+(i?'':'active')+'"><span>№ '+k+' · '+name+'</span><span>'+res+'</span><b>'+val+'</b></li>').join('');
      status.textContent='Запусков: '+count+'. '+(msg||'Файл выбран. Витрина пока не менялась.');
    }
    box.onclick=e=>{
      const b=e.target.closest('button'); if(!b)return;
      if(b.hasAttribute('data-reset')){idx=0;saved=null;count=0;history=[];draw();return}
      if(b.dataset.file!==undefined){idx=+b.dataset.file;draw();return}
      if(!b.hasAttribute('data-go'))return;
      const {cut,sum,error}=inspect(idx);count++;
      if(error){draw('Отказ. '+error+'. Витрина не изменилась.');return}
      if(saved && cut<=saved.cut){draw(cut===saved.cut?'Повтор. Вторая строка не появилась.':'Старый срез. Более свежий итог сохранён.');return}
      saved={cut,sum};
      draw(idx===4?'Записано. Реестр не содержит статусов и пропустил ошибку по 1017. Нужна сверка с журналом.':'Записано. В витрине одна строка за 8 марта.');
    };
    draw();
    return {describe:()=>batches[idx].title+', '+box.querySelector('.de-saved').innerText+' · '+status.textContent};
  }
  const questions = {
    q1: { sec: "method", q: "В реестре номера 1017, 1068 и 1082, в файле — 1068, 1068 и 1082. Что покажет сравнение числа строк?",
      opts: [["В файле на строку больше"],["В обоих списках по три строки",1],["В файле на одну строку меньше"]],
      why: "Строк столько же, сколько в реестре. Чтобы заметить повтор, проверьте, сколько раз встречается каждый номер. Чтобы найти пропуск, сравните номера из файла со списком в реестре." },
    q2: { sec: "idea", q: "На 12 марта у заказов 1068 и 1082 стоит статус paid, у 1017 — cancelled. Почему после потери строки 1017 сумма оплат осталась равной 6 500 ₽?",
      opts: [["Сумму заказа взяли из реестра"],["Оплату и возврат записали отдельно"],["Вклад заказа уже был нулевым",1]],
      why: "Сумма двух оплат остаётся прежней. При потере любой оплаченной строки итог уменьшится. Реестр помогает обнаружить пропуск, но восстановить статус из него нельзя." },
    q3: { sec: "code", q: "Какой срез обновит строку на начало 12 марта при этом условии?",
      opts: [["На начало 13 марта",1],["На начало 12 марта"],["На начало 10 марта"]],
      why: "Новая дата должна быть строго больше сохранённой. Равная дата означает повтор в нашем примере, а более ранняя относится к прошлому состоянию.", code: "WHERE excluded.cutoff > daily.cutoff", lang: "sql" },
    q4: { sec: "method", q: "Из-за сбоя подтверждения дважды пришёл один и тот же полный файл. Что показывает идемпотентность записи?",
      opts: [["В журнале две записи об успешной загрузке"],["В витрине одна строка с прежней суммой",1],["В витрине две одинаковые строки"]],
      why: "Мы проверяем состояние витрины. Две строки означали бы дубль. Число сообщений само по себе не показывает, изменились ли данные." },
    q5: { sec: "limits", q: "Функция total сверяет номера и суммы с реестром и проверяет, допустим ли статус. Какую ошибку она пропустит?",
      opts: [["Повтор строки с номером 1082 в конце файла"],["Замена суммы 2 860 ₽ на 286 000 ₽"],["Замена cancelled на paid у 1017",1]],
      why: "Оба статуса разрешены, а состояния заказа в реестре нет. Номер, встретившийся второй раз, и неверная сумма вызовут исключение." },
    q6: { sec: "nuances", q: "В новой выгрузке пропал заказ 1017. Загрузка остановилась, последний полный срез был на 12 марта. Как сообщить читателю и о причине, и об актуальности отчёта?",
      opts: [["«Нет заказа 1017. Показан срез на 12 марта»",1],["«Загрузка остановлена. В файле две строки из трёх»"],["«Срез на 12 марта. Сумма по-прежнему 6 500 ₽»"]],
      why: "Сообщение называет пропущенный заказ и дату последнего полного среза. Даже если сумма не изменилась, читателю важно знать, что новую выгрузку не приняли." },
    q7: { sec: "task", q: "Магазин добавил разрез по валюте. За день бывают и рубли, и евро. Что изменить в ключе витрины при одной строке на валюту в день?",
      opts: [["Взять дату"],["Взять дату и валюту",1],["Взять дату и сумму за день"]],
      why: "У одного дня появятся две записи. Пара из даты и валюты различает их. Суммы могут совпадать или меняться при пересчёте и не подходят для идентификации строки." }
  };
  const code = {
    read: { title: "1. Прочитать файл и сверить заказы", lang: "python", badge: "проверено · Python 3.11",
      code: `import csv
import sqlite3

# Контрольный реестр магазина, отдельный от файла статусов.
expected = {1017: 2860, 1068: 4460, 1082: 2040}

def total(rows):
    seen = set()
    rub = 0
    for row in rows:
        key = int(row["order_id"])
        amount = int(row["amount"])
        status = row["status"]
        if key in seen:
            raise ValueError(f"Дубль {key}")
        if expected.get(key) != amount:
            raise ValueError(f"Проверьте заказ {key}")
        if status not in {"created", "paid", "cancelled"}:
            raise ValueError(f"Неизвестный статус {status}")
        seen.add(key)
        if status == "paid":
            rub += amount
    if seen != set(expected):
        raise ValueError(f"Нет заказов {sorted(set(expected) - seen)}")
    return rub

with open("orders.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))

print(len(rows), total(rows))`,
      out: `3 6500` },
    store: { title: "2. Записать результат и повторить загрузку", lang: "python", badge: "проверено · Python 3.11",
      code: `db = sqlite3.connect("mart.sqlite")
db.execute("""
    CREATE TABLE IF NOT EXISTS daily (
        day TEXT PRIMARY KEY,
        cutoff TEXT NOT NULL,
        rub INTEGER NOT NULL
    )
""")

def publish(db, batch, cutoff):
    amount = total(batch)
    with db:
        db.execute("""
            INSERT INTO daily(day, cutoff, rub) VALUES (?, ?, ?)
            ON CONFLICT(day) DO UPDATE
            SET cutoff = excluded.cutoff, rub = excluded.rub
            WHERE excluded.cutoff > daily.cutoff
        """, ("2026-03-08", cutoff, amount))

def report():
    print(db.execute("SELECT * FROM daily ORDER BY day").fetchall())

publish(db, rows, "2026-03-12")
publish(db, rows, "2026-03-12")
report()`,
      out: `[('2026-03-08', '2026-03-12', 6500)]` },
    reject: { title: "3. Проверить два способа испортить отчёт", lang: "python", badge: "проверено · Python 3.11",
      code: `incomplete = [r for r in rows if r["order_id"] != "1017"]
try:
    publish(db, incomplete, "2026-03-13")
except ValueError as error:
    print(error)

# До отмены все три заказа были оплачены.
older = [dict(r, status="paid") for r in rows]
publish(db, older, "2026-03-10")
report()
db.close()`,
      out: `Нет заказов [1017]
[('2026-03-08', '2026-03-12', 6500)]` }
  };
  window.PAGE = {
    id: "de-1-2", short: "DE-01", title: "Первая загрузка данных",
    where: "модуль «Дата инженерия», тема 01 «От заказа до отчёта», страница 1.2",
    aiData: "Учебный магазин shop. Три заказа от 8 марта 2026 года. Срез на начало 9 марта даёт 4 900 ₽, на 10 марта 9 360 ₽, на 12 марта 6 500 ₽.",
    scene: {
      parts: [{"n":"01","name":"Файл","s":[0,1]},{"n":"02","name":"Сверка","s":[2,3]},{"n":"03","name":"Запись","s":[4,5]},{"n":"04","name":"Пропуск","s":[6,7]},{"n":"05","name":"Версии","s":[8,9]}],
      steps: frames.map(([title,body])=>({title,body:"<p>"+body+"</p>",dur:2300})),
      info: "08.03.26", mount, aiNote: "Повтор или старый срез оставляет прежний итог. Отсутствие отменённого заказа не меняет сумму, но нарушает полноту."
    },
    widgets:{lab}, questions, code,
    glossary: {
      pipeline: {"t":"Конвейер обработки данных","en":"Data pipeline","d":"Связанные шаги, которые переносят и преобразуют данные от источника до потребителя. У каждого шага есть вход и результат."},
      registry: {"t":"Реестр заказов","en":"Order register","d":"Независимый перечень ожидаемых номеров и сумм. Помогает сверить состав поставки, даже если отсутствующий заказ не влияет на итог."},
      etl: {"t":"ETL","en":"Extract, Transform, Load","d":"Порядок обработки, при котором записи извлекают из источника, преобразуют и загружают в целевую систему."},
      snapshot: {"t":"Полный снимок","en":"Full snapshot","d":"Все записи оговорённой группы на определённый момент, включая объекты, которые с прошлого раза не менялись."},
      key: {"t":"Ключ","en":"Key","d":"Поле или набор полей, позволяющих отличить одну запись от другой в пределах таблицы."},
      pk: {"t":"Первичный ключ","en":"Primary key","d":"Выбранный ключ таблицы, уникальность которого обеспечивает база. В итоговой таблице ключом служит календарный день."},
      upsert: {"t":"UPSERT","en":"Update or insert","d":"Операция записи, при которой конфликт уникального ключа может привести к обновлению существующей строки или пропуску записи."},
      idem: {"t":"Идемпотентность","en":"Idempotency","d":"Свойство операции, при котором повторное применение к тем же данным оставляет выбранный результат таким же, как после первого применения."},
      transaction: {"t":"Транзакция","en":"Transaction","d":"Группа операций с базой данных, изменения которой можно зафиксировать вместе или отменить при ошибке."}
    },
    materials: [
      ["orders.csv","Состояние заказов от 8 марта на начало 12 марта"],
      ["load.py","Полный скрипт проверки, записи и повторной загрузки"],
      ["checks.py","Независимые проверки пропуска, дубля, неверной суммы и повторной доставки"],
      ["practice.md","Два задания, ответы и пример ошибки, которую пропускает реестр"],
      ["de-1-2-first-load.md","Текст урока, анимация по шагам, вопросы и глоссарий"]
    ],
    prompts: [
      ["Проверить повтор","Предложи последовательность из трёх поставок из урока. Попроси предсказать итог после каждой, затем сопоставь мой ответ с кодом."],
      ["Проверить реестр","Попроси меня придумать пример файла с верными номерами и суммами, но ошибочным статусом. Проверь его по функции total и объясни, какой независимый источник нужен."],
      ["Объяснить инцидент","Дай мне задачу написать аналитику о неполном файле. Проверь, указал ли я дату проверенного среза, причину остановки и дальнейшие действия."]
    ]
  };
})();
