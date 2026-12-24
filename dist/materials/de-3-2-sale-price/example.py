from pathlib import Path
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys = ON")
db.executescript(Path("schema.sql").read_text(encoding="utf-8"))

def prices():
    return db.execute("""
        SELECT l.order_id, c.name, p.list_price, l.sale_price
        FROM lines l JOIN products p ON l.product_id=p.id
        JOIN categories c ON p.category_id=c.id
        ORDER BY l.order_id
    """).fetchall()

print("До:", prices())
db.execute("UPDATE products SET list_price=1290 WHERE id=4")
db.execute("UPDATE categories SET name='Домашний текстиль' WHERE id=7")
db.commit()
print("После:", prices())
assert [(r[2], r[3]) for r in prices()] == [(1290, 1120), (1290, 900)]

tests = [
    ("позиция", "INSERT INTO lines VALUES (1068,1,4,1,900)"),
    ("артикул", "INSERT INTO products VALUES (9,'P04',7,1200)"),
    ("заказ", "INSERT INTO lines VALUES (9999,1,4,1,900)"),
]
for label, sql in tests:
    try:
        db.execute(sql)
    except sqlite3.IntegrityError:
        db.rollback()
        print("Отказ:", label)
    else:
        raise AssertionError(label)
assert len(prices()) == 2
