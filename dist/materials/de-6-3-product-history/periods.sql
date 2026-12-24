with versions(key, period) as (values
 (501,tsrange('2026-03-01 00:00','2026-03-09 12:00','[)')),
 (502,tsrange('2026-03-09 12:00',null,'[)'))),
buys(id,ts) as (values
 (1017,timestamp '2026-03-08 16:54:49'),
 (2001,timestamp '2026-03-09 12:00:00'),
 (2002,timestamp '2026-03-09 12:01:00'))
select id,count(key),min(key)
from buys left join versions on period @> ts
group by id order by id;
