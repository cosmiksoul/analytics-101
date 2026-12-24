import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
pragma foreign_keys=on;
create table account_hub(src text, local_id int, loaded text,
 primary key(src,local_id));
insert into account_hub values
 ('web',111,'2026-03-09'),('desk',111,'2026-03-09'),('desk',812,'2026-03-09');
create table order_hub(src text, num int, loaded text, primary key(src,num));
insert into order_hub values
 ('web',1068,'2026-03-09'),('desk',1068,'2026-03-09'),('desk',1070,'2026-03-09');
create table buyer_link(src text, num int, local_id int, loaded text,
 primary key(src,num,local_id),
 foreign key(src,num) references order_hub,
 foreign key(src,local_id) references account_hub);
insert into buyer_link values
 ('web',1068,111,'2026-03-09'),('desk',1068,111,'2026-03-09'),
 ('desk',1070,812,'2026-03-09');
create table account_sat(src text, local_id int, loaded text, tier text,
 primary key(src,local_id,loaded),
 foreign key(src,local_id) references account_hub);
insert into account_sat values
 ('desk',812,'2026-03-09','basic'),('desk',812,'2026-03-10','silver');
create table mapping(src text, local_id int, customer text,
 primary key(src, local_id));
insert into mapping values ('web',111,'C7'),('desk',111,'C9'),('desk',812,'C7');
create table sales(src text, num int, amount int, primary key(src,num));
insert into sales values ('web',1068,4460),('desk',1068,1200),('desk',1070,800);
create view linked as select src,num,local_id,amount
 from sales join buyer_link using(src,num);
""")
bad = list(db.execute("""
    select local_id,sum(amount) from linked group by local_id order by local_id
"""))
good = list(db.execute("""
    select customer,sum(amount) from linked join mapping using(src,local_id)
    group by customer order by customer
"""))
print(bad)
print(good)
print(list(db.execute("select loaded,tier from account_sat order by loaded")))
assert bad == [(111, 5660), (812, 800)]
assert good == [("C7", 5260), ("C9", 1200)]
