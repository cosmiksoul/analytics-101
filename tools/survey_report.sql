-- Опрос об учебнике. Одна строка в таблице соответствует одной отправленной анкете.
-- Сумма относится к одной выбранной функции. Это намерение, а не покупка.

-- Готовность платить
select count(*) as "Анкет",
       count(*) filter (where payment = 'free') as "Только бесплатно",
       count(*) filter (where payment = 'unsure') as "Не решили",
       count(*) filter (where payment = 'once') as "Только разово",
       count(*) filter (where payment = 'unknown_price') as "Подписка без оценки цены",
       count(monthly_usd) as "Указали цену в месяц",
       count(*) filter (where monthly_usd >= 5) as "От $5",
       count(*) filter (where monthly_usd >= 10) as "От $10"
from public.a101_survey;

-- Полезные функции и первый платный выбор
with formats(code, label) as (values
  ('video','Видеоуроки'), ('progress','План занятий и прогресс'),
  ('trainer','Тренажёр SQL и Python'), ('contest','Задачи с рейтингом'),
  ('interview','Разборы собеседований'), ('review','Проверка проекта'),
  ('group','Учёба в группе'), ('own','Свой вариант')
)
select f.label as "Функция", count(s.id) as "Пригодится",
       count(*) filter (where priority = f.code) as "Готовы платить",
       count(*) filter (where priority = f.code and payment = 'once') as "Разово",
       count(*) filter (where priority = f.code and payment = 'unknown_price') as "Без оценки цены",
       count(*) filter (where priority = f.code and monthly_usd >= 5) as "От $5/мес.",
       count(*) filter (where priority = f.code and monthly_usd >= 10) as "От $10/мес."
from formats f left join public.a101_survey s on f.code = any(s.useful)
group by f.code, f.label order by 3 desc, 2 desc, 1;

-- Что помешало учиться и для кого это важно
select case obstacle
         when 'start' then 'Неясно, с чего начать' when 'theory' then 'Непонятно объяснение'
         when 'time' then 'Мало времени' when 'practice' then 'Сложная задача'
         when 'feedback' then 'Нет обратной связи' when 'motivation' then 'Трудно заниматься регулярно'
         when 'none' then 'Ничего' when 'new' then 'Только начинают' else 'Другое'
       end as "Препятствие", count(*) as "Анкет",
       count(*) filter (where goal = 'first') as "Первая работа",
       count(*) filter (where goal = 'work') as "Рабочая задача",
       count(*) filter (where goal = 'switch') as "Смена профессии",
       count(*) filter (where goal = 'interview') as "Собеседование",
       count(*) filter (where goal = 'interest') as "Из интереса",
       count(*) filter (where goal = 'explore') as "Присматриваются"
from public.a101_survey group by obstacle order by 2 desc, 1;

-- Что возвращало к учёбе
select case motivator
         when 'goal' then 'Конкретная задача' when 'routine' then 'Расписание'
         when 'feedback' then 'Прогресс или отзывы' when 'deadline' then 'Срок сдачи'
         when 'group' then 'Группа или наставник' when 'money' then 'Потраченные деньги'
         when 'interest' then 'Интерес' when 'none' then 'Ничего' else 'Другое'
       end as "Причина", count(*) as "Анкет"
from public.a101_survey group by motivator order by 2 desc, 1;

-- Последние два курса в одной анкете
select count(*) as "Сопоставимых пар",
       count(*) filter (where last_free = 'finished' and last_paid = 'finished') as "Окончили оба",
       count(*) filter (where last_free = 'finished' and last_paid = 'stopped') as "Только бесплатный",
       count(*) filter (where last_free = 'stopped' and last_paid = 'finished') as "Только платный",
       count(*) filter (where last_free = 'stopped' and last_paid = 'stopped') as "Бросили оба"
from public.a101_survey
where last_free in ('finished','stopped') and last_paid in ('finished','stopped');
