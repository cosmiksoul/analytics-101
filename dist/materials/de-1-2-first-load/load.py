import csv
import sqlite3

# Контрольный реестр магазина, отдельный от файла статусов.
expected = {1017: 2860, 1068: 4460, 1082: 2040}

def total(rows):
    seen = set()
    rub = 0
    for row in rows:
        key = int(row["order_id"])
        amount = int(row["amount"])
        status = row["status"]
        if key in seen:
            raise ValueError(f"Дубль {key}")
        if expected.get(key) != amount:
            raise ValueError(f"Проверьте заказ {key}")
        if status not in {"created", "paid", "cancelled"}:
            raise ValueError(f"Неизвестный статус {status}")
        seen.add(key)
        if status == "paid":
            rub += amount
    if seen != set(expected):
        raise ValueError(f"Нет заказов {sorted(set(expected) - seen)}")
    return rub

with open("orders.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))

print(len(rows), total(rows))

db = sqlite3.connect("mart.sqlite")
db.execute("""
    CREATE TABLE IF NOT EXISTS daily (
        day TEXT PRIMARY KEY,
        cutoff TEXT NOT NULL,
        rub INTEGER NOT NULL
    )
""")

def publish(db, batch, cutoff):
    amount = total(batch)
    with db:
        db.execute("""
            INSERT INTO daily(day, cutoff, rub) VALUES (?, ?, ?)
            ON CONFLICT(day) DO UPDATE
            SET cutoff = excluded.cutoff, rub = excluded.rub
            WHERE excluded.cutoff > daily.cutoff
        """, ("2026-03-08", cutoff, amount))

def report():
    print(db.execute("SELECT * FROM daily ORDER BY day").fetchall())

publish(db, rows, "2026-03-12")
publish(db, rows, "2026-03-12")
report()

incomplete = [r for r in rows if r["order_id"] != "1017"]
try:
    publish(db, incomplete, "2026-03-13")
except ValueError as error:
    print(error)

# До отмены все три заказа были оплачены.
older = [dict(r, status="paid") for r in rows]
publish(db, older, "2026-03-10")
report()
db.close()
