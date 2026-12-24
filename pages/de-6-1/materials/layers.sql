begin;
create schema raw;
create schema stage;
create schema mart;
create table raw.orders(id int primary key, day date, amount int);
insert into raw.orders values
 (1082,'2026-03-08',2040),(1017,'2026-03-08',2860),(1068,'2026-03-08',4460);
create table raw.events(id int, ts timestamp, status text);
insert into raw.events values
 (1082,'2026-03-08 10:25:42','created'),(1082,'2026-03-08 10:52:42','paid'),
 (1017,'2026-03-08 16:54:49','created'),(1017,'2026-03-08 16:57:49','paid'),
 (1068,'2026-03-08 23:38:59','created'),(1068,'2026-03-09 00:09:59','paid');
create view stage.events as
 select *, row_number() over (partition by id,cut order by ts desc) as pos
 from raw.events cross join
 (values(timestamp '2026-03-09 00:00'),(timestamp '2026-03-09 00:15')) bounds(cut)
 where ts < cut;
create table mart.daily as
 select day,cut,count(*) paid,sum(amount) total
 from raw.orders join stage.events using(id)
 where pos=1 and status='paid' group by day,cut;
select * from mart.daily order by cut;
rollback;
