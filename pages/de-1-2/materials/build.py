"""Собираем скрипт из трёх блоков статьи и сверяем поставку с журналом."""
import csv
import sqlite3
from contextlib import closing


def build(m):
    m.versions = "Проверено на Python 3.11 и SQLite 3.53."
    m.extra = "В новой папке с распакованными файлами выполните python load.py, затем python checks.py. Появится витрина mart.sqlite. Повторите запуск и сравните результат. Изменяйте данные в копии папки."
    m.take("orders.csv")
    m.take("checks.py")
    m.take("practice.md")
    data = m.pdir.parents[1] / "data" / "shop" / "shop.sqlite"
    with closing(sqlite3.connect(data.as_uri() + "?mode=ro", uri=True)) as db:
        reference = db.execute("""
            SELECT o.order_id,
                   (SELECT l.status FROM order_status_log l WHERE l.order_id = o.order_id
                    AND l.changed_at < '2026-03-12 00:00:00' ORDER BY l.changed_at DESC LIMIT 1),
                   o.amount
            FROM orders o WHERE o.order_date = '2026-03-08' ORDER BY o.order_id
        """).fetchall()
    with (m.out / "orders.csv").open(encoding="utf-8", newline="") as f:
        rows = [(int(r["order_id"]), r["status"], int(r["amount"])) for r in csv.DictReader(f)]
    m.check("CSV совпадает со срезом shop на начало 12 марта", rows == reference)
    keys = ["read", "store", "reject"]
    m.put("load.py", "\n\n".join(m.page_code(k).rstrip() for k in keys) + "\n")
    out = "\n".join(m.page_out(k) for k in keys)
    m.run(["python", "load.py"], expect=out)
    m.run(["python", "load.py"], expect=out, what="повтор на заполненной базе")
    m.run(["python", "checks.py"], expect="Проверки пройдены.")
