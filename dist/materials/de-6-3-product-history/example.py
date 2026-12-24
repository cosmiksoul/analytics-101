import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
create table buys(id integer primary key, pid int, ts text, amount int);
insert into buys values
 (1017,25,'2026-03-08 16:54:49',2860),
 (2001,25,'2026-03-09 12:00:00',2860),
 (2002,25,'2026-03-09 12:01:00',2860);
create table current_product(pid int primary key, category text);
insert into current_product values(25,'light');
update current_product set category='office' where pid=25;
create table history(version integer primary key, pid int,
 category text, start_at text, end_at text);
""")
print(db.execute("""select category,sum(amount) from buys
    join current_product using(pid) group by category""").fetchall())

def check(old_end, new_start):
    db.execute("delete from history")
    db.executemany("insert into history values (?,?,?,?,?)", [
        (501,25,"light","2026-03-01 00:00:00",old_end),
        (502,25,"office",new_start,None)])
    rows = db.execute("""
        select b.id, count(h.version), group_concat(h.version)
        from buys b left join history h
          on b.pid=h.pid and b.ts>=h.start_at
          and (b.ts<h.end_at or h.end_at is null)
        group by b.id order by b.id
    """).fetchall()
    print(rows)
    return [r[1] for r in rows]

noon = "2026-03-09 12:00:00"
later = "2026-03-09 12:00:01"
assert check(noon, noon) == [1, 1, 1]
assert check(noon, later) == [1, 0, 1]
assert check(later, noon) == [1, 2, 1]
