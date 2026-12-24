import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
create table calendar(day int primary key, required int, expected int);
insert into calendar values
 (2,1,3),(3,1,3),(4,1,3),(5,1,3),(6,1,3),(7,0,0),(8,1,3);
create table deliveries(day int primary key, received text, ready text,
 parts int, amount int, control int);
insert into deliveries values
 (2,'07:40','07:55',3,300,300),
 (3,'08:04','08:12',3,400,400),
 (4,'07:34','07:50',3,0,0),
 (5,'07:30','07:45',2,600,600),
 (8,'07:50','07:59',3,800,800);
""")
def score(limit, first=2):
    rows = db.execute("""
        select day, case when parts = expected and amount = control
                           and received <= ready and ready <= ?
                    then 1 else 0 end as ok
        from calendar left join deliveries using(day)
        where required=1 and day>=? order by day
    """, (limit, first)).fetchall()
    n = sum(ok for _, ok in rows)
    print(limit, rows, f"{n}/{len(rows)}", f"{n/len(rows):.1%}")
    return n, len(rows)

assert score("08:00") == (3,6)
assert score("08:15") == (4,6)
assert score("08:00",6) == (1,2)
