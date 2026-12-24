import sqlite3

db = sqlite3.connect(":memory:")
db.execute("create table sales_v1(amount int)")
db.execute("create table sales_v2(paid_kopecks int)")
db.execute("insert into sales_v1 values (6500)")
db.execute("insert into sales_v2 values (650000)")

def read(sql):
    try:
        return db.execute(sql).fetchone()[0]
    except sqlite3.OperationalError as problem:
        if "no such column" not in str(problem):
            raise
        return "missing"

for name, old, new in [
    ("replace", "sales_v2", "sales_v2"),
    ("early", "sales_v1", "sales_v1"),
    ("unit", "(select paid_kopecks as amount from sales_v2)", "sales_v2"),
    ("both", "sales_v1", "sales_v2"),
]:
    rub = read(f"select amount from {old}")
    kop = read(f"select paid_kopecks from {new}")
    valid = (rub, kop) == (6500, 650000)
    print(name, rub, kop, valid)
    assert valid == (name == "both")
