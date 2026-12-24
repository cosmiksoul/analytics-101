-- Для пустой учебной базы PostgreSQL 17, нужны права CREATE ROLE.
-- Пример полностью отменяется в конце.
begin;
create role de_demo_reader nologin;
create schema de_demo;
create table de_demo.releases (
  revision integer, day date, paid integer, primary key(revision,day)
);
insert into de_demo.releases values
  (1,'2026-03-08',9360), (2,'2026-03-08',6500);
create table de_demo.active (
  singleton integer primary key check (singleton=1), revision integer not null
);
insert into de_demo.active values(1,1);
create view de_demo.daily as
  select day,paid,revision from de_demo.releases join de_demo.active using(revision);
grant usage on schema de_demo to de_demo_reader;
grant select on de_demo.daily to de_demo_reader;

set local role de_demo_reader;
select * from de_demo.daily;
reset role;
savepoint before_switch;
update de_demo.active set revision=2 where singleton=1 and revision=1;
set local role de_demo_reader;
select * from de_demo.daily;
select has_table_privilege(current_user,'de_demo.releases','SELECT') as direct_read;
reset role;
rollback to savepoint before_switch;
set local role de_demo_reader;
select * from de_demo.daily;
reset role;
rollback;
