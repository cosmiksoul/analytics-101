import sqlite3

expected = {2:300, 3:400, 4:500, 5:600, 6:700, 7:800, 8:6500}
states = {2:"success", 4:"success", 6:"success", 7:"success", 8:"failed"}
policies = {
    "none": {None},
    "failed": {None, "failed"},
    "completed": {None, "failed", "success"},
}
plans = {}
for name, allowed in policies.items():
    days = [day for day in expected if states.get(day) in allowed]
    plans[name] = days
    print(name, days, "minutes", 4 * ((len(days) + 1) // 2))

db = sqlite3.connect(":memory:")
db.execute("create table daily(day int primary key, amount int not null)")
initial = [(d, expected[d]) for d, s in states.items() if s == "success"]
db.executemany("insert into daily values (?,?)", initial + [(8,9360)])
assert plans["failed"] == [3,5,8]
for _ in range(2):
    with db:
        db.executemany("""
            insert into daily values (?,?)
            on conflict(day) do update set amount=excluded.amount
        """, [(day, expected[day]) for day in plans["failed"]])
    rows = list(db.execute("select * from daily order by day"))
    assert rows == sorted(expected.items())
    print(len(rows), sum(v for _, v in rows))
