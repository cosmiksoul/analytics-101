(() => {
  const drawArt = function art(id,k) {
 const t=(x,y,s,c="#dce8f8",size=14)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}">${s}</text>`;
 const box=(x,y,w,h,active)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${active?"#123c40":"#18283e"}" stroke="${active?"#64ddc5":"#39516d"}"/>`;
 const line=(x,y,X,Y,c="#49637f")=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="2"/>`;
 let a="";
 if(id===1){
  a+=t(16,25,"ПРОВЕРКА / РЕЧНОЙ","#90aecb",12);
  a+=box(12,40,336,62,k<2)+t(24,62,"SELECT  closed_at − ticket_at","#a4dfd6",13)+t(24,86,k<5?"AS ожидание":"AS время_по_талону",k<5?"#ffbd79":"#68e0c8",16);
  a+=t(16,130,"Р5 · границы наблюдения","#a9bdd5");
  a+=line(32,166,328,166);
  a+=`<circle cx="32" cy="166" r="5" fill="#63dfc7"/><circle cx="328" cy="166" r="5" fill="#63dfc7"/>`;
  if(k>=2)a+=`<path d="M32 166H328" stroke="#63dfc7" stroke-width="6" stroke-linecap="round"/>`;
  a+=t(16,190,"18:52")+t(280,190,"19:16");
  if(k>=3)a+=t(125,151,"24 минуты","#68e0c8");
  a+=box(12,216,336,74,k>=6)+t(24,240,k<4?"Начало у окна неизвестно":k<6?"Подпись меняет смысл":k===6?"Правка обязательна":"Повторная сверка",k<4?"#ffbd79":"#68e0c8",15)+t(24,264,k<6?"Ожидание отдельно не измерено":"Р5 по-прежнему даёт 24 минуты","#a9bdd5",13);
 } else if(id===2){
  a+=t(16,25,"ЖУРНАЛ / ВИЗИТ Р8","#90aecb",12);
  const rows=[["Вызов","Приглашение"],["Начало","Подтверждение у окна"],["Доставка","Ключ события"]];
  rows.forEach(([h,s],i)=>{
   const y=43+i*78,active=i===0?k>=1:i===1?k>=3:k>=4;
   a+=box(12,y,336,68,active)+t(24,y+24,h,active?"#68e0c8":"#8ca2bc",16)+t(24,y+47,s,"#b5c7dc",13);
   if(active)a+=t(245,y+25,i===0?(k>=2?"2 раза":"1 раз"):i===1?"1 раз":k>=5?"E8 · E8":"E8","#68e0c8",13);
  });
  a+=t(16,301,k>=7?"В наборе одна строка E8":k>=5?"Две доставки одного события":"Вызов ещё не означает начало","#ffbd79",14);
 } else {
  a+=t(16,25,"ПЛАН / ДО ПЯТНИЦЫ 10:00","#90aecb",12);
  const rows=[["«Речной»","Сверка и записка"],["4 города","Проверка журналов"],["Ответ инженера","После встречи"]];
  rows.forEach(([h,s],i)=>{
   const y=42+i*77,active=i===0?k>=2:i===1?k>=3:k>=4;
   a+=box(12,y,336,66,active)+t(24,y+25,h,active?"#68e0c8":"#a8bcd4",16)+t(24,y+48,s,"#b5c7dc",13);
   if(active)a+=t(252,y+25,i===0?"Готово":i===1?"Отложено":"Ожидаем","#ffbd79",12);
  });
  a+=t(16,300,k>=6?"К встрече сдаём только «Речной»":"До встречи три рабочих часа","#ffbd79",14);
 }
 return `<svg role="img" aria-label="${window.PAGE.scene.steps[k].title} · шаг ${k+1}" viewBox="0 0 360 310" xmlns="http://www.w3.org/2000/svg" font-family="system-ui">${a}</svg>`;
};
  const widget = function widget(box, d) {
 box.innerHTML=`<div class="block-hd"><span class="t">${d.title}<i>опыт</i></span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div><div class="tm5-work"><p>${d.hint}</p><div class="tm5-choices" role="group" aria-label="${d.title}">${d.choices.map(([id,label])=>`<button type="button" data-choice="${id}" aria-pressed="false">${label}</button>`).join("")}</div><div class="tm5-result" role="status"></div></div>`;
 let choice="";
 const result=box.querySelector(".tm5-result");
 function draw(id){choice=id;box.querySelectorAll("[data-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.choice===id))); const r=d.results[id];result.textContent=r?r[0]+". "+r[1]:"Выберите вариант, чтобы увидеть разбор.";}
 box.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.hasAttribute("data-reset"))draw("");else if(b.dataset.choice)draw(b.dataset.choice);});
 draw("");
 return {describe:()=>d.title+". "+(d.choices.find(x=>x[0]===choice)?.[1]||"Вариант не выбран")+". "+result.textContent};
};
  const d = {
  "id": 2,
  "steps": [
    {
      "title": "Талон",
      "body": "<p>Визит Р8 начинается с выдачи талона.</p>",
      "dur": 5200
    },
    {
      "title": "Первый вызов",
      "body": "<p>Талон вызвали на табло. Посетитель не подошёл.</p>",
      "dur": 5200
    },
    {
      "title": "Повторный вызов",
      "body": "<p>Талон вызвали снова. Начало ещё не подтверждено.</p>",
      "dur": 5200
    },
    {
      "title": "Начало выдачи",
      "body": "<p>Сотрудник подтвердил начало обслуживания.</p>",
      "dur": 5200
    },
    {
      "title": "Запись события",
      "body": "<p>Создано событие service_started с ключом E8.</p>",
      "dur": 5200
    },
    {
      "title": "Повторная доставка",
      "body": "<p>Сообщение E8 доставлено ещё раз.</p>",
      "dur": 5200
    },
    {
      "title": "Проверка ключа",
      "body": "<p>Две доставки относятся к одному событию.</p>",
      "dur": 5200
    },
    {
      "title": "Одна строка",
      "body": "<p>После обработки остаётся одна запись начала.</p>",
      "dur": 5200
    }
  ],
  "lab": {
    "title": "Прогон события",
    "hint": "Выберите сценарий и сравните действия с ожидаемыми строками.",
    "choices": [
      [
        "normal",
        "Обычный визит"
      ],
      [
        "absent",
        "Неявка"
      ],
      [
        "retry",
        "Повторная доставка"
      ]
    ],
    "results": {
      "normal": [
        "1 событие",
        "Вызов сам по себе не создаёт запись. После подтверждения начала появляется одна строка."
      ],
      "absent": [
        "0 событий",
        "Посетитель не подошёл. Отсутствие начала не подтверждает причину без отдельной отметки."
      ],
      "retry": [
        "1 событие из 2 доставок",
        "Обе доставки имеют один event_id. При обработке повтор удаляют."
      ]
    }
  },
  "test": {
    "title": "Выберите условие записи",
    "hint": "Какое действие должно создавать service_started?",
    "choices": [
      [
        "call",
        "Вызов талона на табло"
      ],
      [
        "start",
        "Подтверждённое начало выдачи"
      ],
      [
        "close",
        "Завершение выдачи"
      ]
    ],
    "results": {
      "call": [
        "Слишком рано",
        "Посетитель может не подойти. Вызов не подтверждает начало."
      ],
      "start": [
        "Подходит",
        "Действие соответствует смыслу события. Проверьте, что подтверждение происходит у окна."
      ],
      "close": [
        "Слишком поздно",
        "Завершение уже есть в журнале. Оно не показывает начало обслуживания."
      ]
    }
  }
};
  const scene = {
    parts:[{n:"01",name:"Исходная ситуация",s:[0,1]},{n:"02",name:"Проверка",s:[2,3]},{n:"03",name:"Ограничения",s:[4,5]},{n:"04",name:"Результат",s:[6,7]}],
    steps:d.steps,info:"Задача на событие",hud:[],legend:"",
    aiNote:"Как узнать, сколько времени покупатель провёл у окна? Договоритесь, в какой момент записывать начало обслуживания. Проверьте два особых случая. Покупатель не подошёл по вызову или терминал дважды отправил одну запись.",
    mount(root) {root.classList.add("tm5-stage");let last=-1;return {render(k){if(k!==last){last=k;root.innerHTML=drawArt(d.id,k);}}};}
  };
  window.PAGE = {
  "id": "team-5-2",
  "short": "TEAM-05",
  "title": "Как поставить задачу на новое событие",
  "where": "модуль «Аналитик в команде», тема 05 «Как договориться с коллегами», урок 5.2",
  "aiData": "Как узнать, сколько времени покупатель провёл у окна? Договоритесь, в какой момент записывать начало обслуживания. Проверьте два особых случая. Покупатель не подошёл по вызову или терминал дважды отправил одну запись.",
  "code": {
    "demo": {
      "title": "Задание на service_started",
      "badge": "Учебный пример",
      "lang": "text",
      "code": "Когда: сотрудник подтвердил фактическое начало выдачи.\nПоля: event_id, visit_id, point_id, started_at с часовым поясом.\nПовторная доставка сохраняет event_id. В наборе одна запись на событие.\nПроверки: обычный визит — 1; неявка — 0; повторная доставка — 1.",
      "out": "Менеджер продукта подтвердит смысл действия, разработчик оценит работу. До внедрения время у окна неизвестно."
    }
  },
  "questions": {
    q1: {
      "sec": "method",
      "q": "Что создаёт событие начала?",
      "opts": [
        [
          "Вызов талона"
        ],
        [
          "Подтверждение начала выдачи",
          1
        ],
        [
          "Открытие карточки"
        ]
      ],
      "why": "Подтверждение относится к фактическому действию у окна. Вызов может повториться."
    },
    q2: {
      "sec": "check",
      "q": "Посетитель не подошёл. Сколько записей начала ожидается?",
      "opts": [
        [
          "Ноль",
          1
        ],
        [
          "Одна"
        ],
        [
          "Две"
        ]
      ],
      "why": "Не было обслуживания. Причину отсутствия события выясняют отдельно."
    },
    q3: {
      "sec": "check",
      "q": "Как распознать повторную доставку?",
      "opts": [
        [
          "По близкому времени"
        ],
        [
          "По одному пункту"
        ],
        [
          "По одинаковому event_id",
          1
        ]
      ],
      "why": "Время и пункт могут совпасть у разных событий. Ключ сохраняется при повторной доставке."
    },
    q4: {
      "sec": "check",
      "q": "Какую отметку взять за начало обслуживания при расчёте его длительности?",
      "opts": [
        [
          "Время получения сообщения"
        ],
        [
          "Время начала действия",
          1
        ],
        [
          "Время вызова талона"
        ]
      ],
      "why": "Сообщение может прийти с задержкой. Из времени завершения вычтите время фактического начала обслуживания."
    },
    q5: {
      "sec": "check",
      "q": "Что останется неизвестным после внедрения?",
      "opts": [
        [
          "Время прихода в очередь",
          1
        ],
        [
          "Время начала выдачи"
        ],
        [
          "Время завершения выдачи"
        ]
      ],
      "why": "Новое событие фиксирует начало у окна. Приход в очередь требует отдельного наблюдения."
    }
  },
  "glossary": {
    "t1": {
      "t": "Событие",
      "en": "Event",
      "d": "Запись о конкретном действии или изменении в системе."
    },
    "t2": {
      "t": "Идентификатор события",
      "en": "Event ID",
      "d": "Ключ, по которому можно распознать повторную доставку той же записи."
    },
    "t3": {
      "t": "Повторная доставка",
      "en": "Redelivery",
      "d": "Повторная передача уже созданного сообщения."
    }
  },
  "materials": [
    [
      "README.md",
      "Как работать с материалами"
    ],
    [
      "practice.md",
      "Условие и разбор"
    ],
    [
      "example.txt",
      "Учебный пример"
    ],
    [
      "template.txt",
      "Шаблон самостоятельной работы"
    ]
  ],
  "prompts": [
    [
      "Проверить черновик",
      "Проверь мой учебный ответ по условию урока. Назови конкретные пробелы и предложи один способ проверки. Не добавляй вымышленных фактов."
    ]
  ]
};
  window.PAGE.scene=scene;
  const compose = function compose(box, cfg) {
 box.innerHTML=`<div class="block-hd"><span class="t">${cfg.title}<i>опыт</i></span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div>
 <div class="tm5-work"><p>${cfg.hint}</p><div class="tm5-fields">${cfg.fields.map(([label,opts],i)=>`<label>${label}<select data-field="${i}"><option value="">Выберите</option>${opts.map((o,j)=>`<option value="${j}">${o}</option>`).join("")}</select></label>`).join("")}</div>
 <div class="tm5-preview" aria-live="polite"></div><button type="button" class="btn" data-check>Проверить черновик</button><div class="tm5-result" role="status"></div></div>`;
 const fields=[...box.querySelectorAll("select")], preview=box.querySelector(".tm5-preview"), status=box.querySelector(".tm5-result");
 function draw(check){
  preview.textContent=cfg.fields.map(([label,opts],i)=>label+" — "+(fields[i].value===""?"не выбрано":opts[+fields[i].value])).join(". ");
  const bad=fields.findIndex((f,i)=>f.value!==String(cfg.right[i]));
  status.textContent=check?(bad<0?cfg.success:cfg.fields[bad][0]+". "+cfg.why[bad]):"Заполните поля и проверьте черновик.";
 }
 box.addEventListener("change",()=>draw(false));
 box.addEventListener("click",e=>{if(e.target.closest("[data-reset]")){fields.forEach(f=>f.value="");draw(false);}else if(e.target.closest("[data-check]"))draw(true);});
 draw(false);
 return {describe:()=>preview.textContent+". "+status.textContent};
};
  const config = {
  "title": "Спецификация события",
  "hint": "Соберите задание на service_started для разработчика.",
  "fields": [
    [
      "Условие",
      [
        "Вызов талона",
        "Подтверждённое начало выдачи",
        "Открытие карточки"
      ]
    ],
    [
      "Поля",
      [
        "event_id, visit_id, point_id, started_at",
        "Только номер пункта",
        "Имя сотрудника и телефон"
      ]
    ],
    [
      "Повторная доставка",
      [
        "Создать новый ключ",
        "Удалить все строки визита",
        "Сохранить event_id и убрать повтор"
      ]
    ],
    [
      "Приёмка",
      [
        "Проверить только обычный визит",
        "Обычный — 1, неявка — 0, повтор — 1",
        "Каждый вызов создаёт строку"
      ]
    ]
  ],
  "right": [
    1,
    0,
    2,
    1
  ],
  "why": [
    "Запись должна подтверждать фактическое начало.",
    "Нужны ключ события, визит, пункт и время.",
    "Повтор доставки сохраняет исходный ключ.",
    "Проверьте все три сценария."
  ],
  "success": "Спецификация готова к обсуждению. Внедрение ещё не выполнено."
};
  window.PAGE.widgets={lab:box=>widget(box,d.lab),test:box=>compose(box,config)};
})();
