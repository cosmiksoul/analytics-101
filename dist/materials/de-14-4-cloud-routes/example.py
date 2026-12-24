import json
import sqlite3
from pathlib import Path

plans = json.loads(Path("routes.json").read_text(encoding="utf-8"))


def check(plan, runs=1):
    if plan["source"] != plan["warehouse"]:
        return "проверить регион"
    if not plan["can_read"]:
        return "нет чтения"
    minutes = sum(plan["minutes"].values())
    cost = runs * plan["units_per_run"] + plan["units_per_day"]
    return minutes, cost, minutes <= 30 and cost <= 100


db = sqlite3.connect(":memory:")
db.create_function("IF", 3, lambda test, yes, no: yes if test else no)
db.execute("CREATE TABLE stage_sales(id INT, order_day TEXT, cut_day TEXT,"
           "status TEXT, amount INT)")
db.executemany("INSERT INTO stage_sales VALUES (?, '2026-03-08', ?, ?, ?)", [
    (1082, "2026-03-10", "paid", 2040),
    (1017, "2026-03-10", "paid", 2860),
    (1068, "2026-03-10", "paid", 4460),
    (1017, "2026-03-12", "cancelled", 2860),
    (1082, "2026-03-12", "paid", 2040),
    (1068, "2026-03-12", "paid", 4460),
])
for name, plan in plans.items():
    sql = Path(plan["query"]).read_text(encoding="utf-8")
    result = db.execute(sql).fetchall()
    print(name, result[0], check(plan), check(plan, 24))
    assert result == [("2026-03-08", "2026-03-10", 9360)]
    assert check(plan)[2] and not check(plan, 24)[2]
    later = db.execute(sql.replace("2026-03-10", "2026-03-12")).fetchone()
    assert later[-1] == 6500
print(check(dict(plans["AWS"], warehouse="eu-central-1")))
print(check(dict(plans["Google"], can_read=False)))
db.close()
