import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(id INTEGER PRIMARY KEY, day TEXT, amount INTEGER);
CREATE TABLE lines(order_id INTEGER, line_no INTEGER, product_id INTEGER,
                   qty INTEGER, price INTEGER, PRIMARY KEY(order_id,line_no));
INSERT INTO orders VALUES
 (1017,'2026-03-08',2860),(1068,'2026-03-08',4460),(1082,'2026-03-08',2040);
INSERT INTO lines VALUES
 (1017,1,25,1,2860), (1068,1,3,1,3340), (1068,2,4,1,1120), (1082,1,31,1,2040);
CREATE VIEW receipt AS
 SELECT o.id, l.line_no, l.product_id, o.amount, l.qty*l.price AS subtotal
 FROM orders AS o JOIN lines AS l ON o.id=l.order_id
 WHERE o.day='2026-03-08';
""")

for row in db.execute("SELECT * FROM receipt ORDER BY id,line_no"):
    print(*row)
before = db.execute("SELECT COUNT(*), SUM(amount) FROM orders WHERE day='2026-03-08'").fetchone()
after = db.execute("""
    SELECT COUNT(*), COUNT(DISTINCT id), SUM(amount), SUM(subtotal)
    FROM receipt
""").fetchone()
print("До соединения:", *before)
print("После соединения:", *after)
assert before == (3, 9360) and after == (4, 3, 13820, 9360)
assert not db.execute("""
    SELECT id FROM receipt GROUP BY id HAVING SUM(subtotal) <> MAX(amount)
""").fetchall()
