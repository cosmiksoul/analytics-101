import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
attach ':memory:' as raw;
attach ':memory:' as mart;
create table raw.orders(id integer primary key, day text, amount int);
insert into raw.orders values
 (1082,'2026-03-08',2040),(1017,'2026-03-08',2860),(1068,'2026-03-08',4460);
create table raw.events(id int, ts text, status text);
insert into raw.events values
 (1082,'2026-03-08 10:25:42','created'),(1082,'2026-03-08 10:52:42','paid'),
 (1017,'2026-03-08 16:54:49','created'),(1017,'2026-03-08 16:57:49','paid'),
 (1068,'2026-03-08 23:38:59','created'),(1068,'2026-03-09 00:09:59','paid');
create temp table bounds(cut text);
create temp view stage as
 select *, row_number() over (partition by id order by ts desc) as pos
 from raw.events cross join bounds where ts < cut;
create table mart.daily(day text, cut text, paid int, total int,
 primary key(day, cut));
""")
for time in ("00:00:00", "00:15:00"):
    db.execute("delete from bounds")
    db.execute("insert into bounds values (?)", ("2026-03-09 " + time,))
    db.execute("""
        insert into mart.daily
        select day, cut, count(*), sum(amount)
        from raw.orders join stage using(id)
        where pos = 1 and status = 'paid' group by day, cut
    """)
rows = list(db.execute("select * from mart.daily order by cut"))
for row in rows:
    print(*row)
assert [r[2:] for r in rows] == [(2, 4900), (3, 9360)]
