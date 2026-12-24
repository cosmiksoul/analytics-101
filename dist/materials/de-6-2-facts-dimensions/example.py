import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
pragma foreign_keys=on;
create table products(pid integer primary key, category text);
insert into products values (31,'decor'),(25,'light'),(3,'textile'),(4,'textile');
create table days(day text primary key, weekday text);
insert into days values ('2026-03-08','Sun');
create table orders(order_id integer primary key, amount int);
insert into orders values (1082,2040),(1017,2860),(1068,4460);
create table lines(order_id int, pid int references products,
 day text references days, qty int, price int, primary key(order_id,pid));
insert into lines values
 (1082,31,'2026-03-08',1,2040),(1017,25,'2026-03-08',1,2860),
 (1068,3,'2026-03-08',1,3340),(1068,4,'2026-03-08',1,1120);
""")
def scalar(sql):
    return db.execute(sql).fetchone()[0]

checks = scalar("select sum(amount) from orders")
repeated = scalar("select sum(amount) from orders join lines using(order_id)")
print(checks, repeated)
assert (checks, repeated) == (9360, 13820)
assert not db.execute("""
    select order_id from orders left join lines using(order_id)
    group by order_id having coalesce(sum(qty*price),0) <> amount
""").fetchall()
groups = list(db.execute("""
    select weekday, category, sum(qty*price) from lines
    join products using(pid) join days using(day)
    group by weekday,category order by category
"""))
for row in groups:
    print(*row)
assert sum(r[2] for r in groups) == checks

a, b = [r[0] * 100 for r in db.execute(
    "select qty*price from lines where order_id=1068 order by pid")]
discount = 10000
assert a + b > 0
first = discount * a // (a + b)
net = (a - first, b - (discount - first))
print(*net, checks * 100 - discount)
assert net == (326512, 109488) and sum(net) == a + b - discount
