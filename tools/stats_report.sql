-- Учтены только браузеры, в которых разрешили статистику. Даты в UTC.
-- Не суммируйте аудитории разных месяцев или уроков как число людей.
select period as "Месяц",
       sum(total) filter (where metric = 'month') as "Посетили сайт",
       coalesce(sum(total) filter (where metric = 'reach1'), 0) as "Открыли урок",
       coalesce(sum(total) filter (where metric = 'reach3'), 0) as "3 и более",
       coalesce(sum(total) filter (where metric = 'reach5'), 0) as "5 и более",
       coalesce(sum(total) filter (where metric = 'reach10'), 0) as "10 и более",
       coalesce(sum(total) filter (where metric = 'reach20'), 0) as "20 и более",
       coalesce(sum(total) filter (where metric = 'reach50'), 0) as "50 и более"
  from a101_usage.counts
 where lesson = '' and metric not in ('day', 'start', 'signup')
 group by period order by period desc;

-- Дневная аудитория за последние 30 дней с первой зарегистрированной активности.
with dates as (select (now() at time zone 'UTC')::date as today)
select today - i as "Дата", coalesce(c.total,0) as "Браузеры",
       coalesce(r.total,0) as "Регистрации", coalesce(s.total,0) as "Начали обучение"
  from dates cross join generate_series(0,29) as i
  left join a101_usage.counts c on c.period = today - i and c.metric = 'day'
  left join a101_usage.counts r on r.period = today - i and r.metric = 'signup'
  left join a101_usage.counts s on s.period = today - i and s.metric = 'start'
 where today - i >= (select min(period) from a101_usage.counts where metric in ('day', 'signup', 'start'))
 order by 1;

-- Воронка по отдельным урокам за текущий месяц. Для другого месяца замените
-- date_trunc(...)::date на первое число нужного месяца, например date '2026-12-01'.
with results as (
  select lesson,
         coalesce(sum(total) filter (where metric = 'open'),0) as opens,
         coalesce(sum(total) filter (where metric = 'end'),0) as endings,
         coalesce(sum(total) filter (where metric = 'done'),0) as marks
    from a101_usage.counts
   where lesson <> '' and period = date_trunc('month',now() at time zone 'UTC')::date
   group by lesson
)
select lesson as "Код", opens as "Открыли", endings as "Увидели конец", marks as "Отметили",
       round(100 * endings / nullif(opens,0),1) as "До конца, %",
       round(100 * marks / nullif(opens,0),1) as "С отметкой, %"
  from results
 order by array_position(array['da','bi','de','ml','ai','team'],split_part(lesson,'-',1)),
          split_part(lesson,'-',2)::int, split_part(lesson,'-',3)::int;
