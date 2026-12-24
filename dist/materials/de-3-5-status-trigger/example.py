import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(id INTEGER PRIMARY KEY, status TEXT NOT NULL);
INSERT INTO orders VALUES (1017,'created'),(1082,'created');
CREATE TABLE history (
    id INTEGER, was TEXT,
    now TEXT CHECK(now IN ('paid','cancelled'))
);
CREATE TRIGGER log_status AFTER UPDATE OF status ON orders
FOR EACH ROW WHEN OLD.status <> NEW.status
BEGIN
  INSERT INTO history VALUES(NEW.id, OLD.status, NEW.status);
END;
""")

def change(key, value):
    try:
        with db:
            db.execute("UPDATE orders SET status=? WHERE id=?", (value, key))
    except sqlite3.IntegrityError:
        print("Отказ журнала:", key, value)

change(1017, "paid")
change(1017, "paid")
change(1082, "paid")
change(1017, "returned")
before = db.execute("SELECT * FROM orders ORDER BY id").fetchall()
print("После ошибки:", before)
assert before == [(1017, "paid"), (1082, "paid")]

with db:
    db.execute("UPDATE orders SET status='cancelled' WHERE status='paid'")
events = db.execute("SELECT * FROM history ORDER BY rowid").fetchall()
print("Переходы:", events)
assert sorted(events) == sorted(
    (k, a, b) for k in [1017, 1082]
    for a, b in [("created", "paid"), ("paid", "cancelled")]
)
