import sqlite3

db = sqlite3.connect(":memory:", isolation_level=None)
db.executescript("""
CREATE TABLE stock(sku INTEGER PRIMARY KEY, qty INTEGER NOT NULL CHECK(qty>=0));
INSERT INTO stock VALUES (31,1);
CREATE TABLE reservations(order_id INTEGER PRIMARY KEY, sku INTEGER);
""")

def reserve(order_id, cancel=False):
    db.execute("BEGIN")
    row = db.execute("""
        UPDATE stock SET qty=qty-1
        WHERE sku=31 AND qty>=1
        RETURNING qty
    """).fetchone()
    if row is None:
        db.execute("ROLLBACK")
        return "нет товара"
    db.execute("INSERT INTO reservations VALUES (?,31)", (order_id,))
    db.execute("ROLLBACK" if cancel else "COMMIT")
    return "отмена" if cancel else "резерв"

print(9000, reserve(9000, cancel=True))
assert db.execute("SELECT qty FROM stock").fetchone() == (1,)
print(9001, reserve(9001))
print(9002, reserve(9002))
left = db.execute("SELECT qty FROM stock").fetchone()[0]
held = db.execute("SELECT order_id FROM reservations").fetchall()
print("Остаток:", left, "Заказы:", held)
assert (left, held) == (0, [(9001,)])
assert left + len(held) == 1
