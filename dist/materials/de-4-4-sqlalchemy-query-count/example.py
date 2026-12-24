import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE customers(id INTEGER PRIMARY KEY);
CREATE TABLE orders(id INTEGER PRIMARY KEY, buyer INTEGER);
INSERT INTO orders VALUES (1017,1),(1082,1),(1068,2);
""")
db.executemany("INSERT INTO customers VALUES (?)", [(i,) for i in range(1, 502)])
log = []
db.set_trace_callback(log.append)

def report(mode, n):
    log.clear()
    if mode == "group":
        result = db.execute("""
            SELECT c.id, COUNT(o.id)
            FROM customers c LEFT JOIN orders o ON o.buyer=c.id
            WHERE c.id<=? GROUP BY c.id ORDER BY c.id
        """, (n,)).fetchall()
    else:
        counts = {key: 0 for key, in db.execute(
            "SELECT id FROM customers WHERE id<=? ORDER BY id", (n,))}
        keys = list(counts)
        size = 1 if mode == "lazy" else 500
        for i in range(0, n, size):
            batch = keys[i:i+size]
            marks = ",".join("?" for _ in batch)
            sql = "SELECT buyer FROM orders WHERE buyer IN (" + marks + ")"
            for buyer, in db.execute(sql, batch):
                counts[buyer] += 1
        result = list(counts.items())
    return result, len(log)

for n in (1, 3, 501):
    reports = [report(m, n) for m in ("lazy", "batch", "group")]
    assert reports[0][0] == reports[1][0] == reports[2][0]
    calls = [r[1] for r in reports]
    print("Клиентов:", n, "Запросов:", *calls)
    assert calls == [1+n, 1+(n+499)//500, 1]
    if n == 3:
        print("По клиентам:", reports[0][0])
        assert reports[0][0] == [(1, 2), (2, 1), (3, 0)]
