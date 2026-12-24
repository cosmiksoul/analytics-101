import sqlite3

# Минуты от полуночи. Идентификатор, продажа, получение, сумма.
events = [("A", -3, -3, 400), ("B", 4, 4, 300), ("C", -1, 7, 150)]


def run(grace, crash):
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE sales(id TEXT PRIMARY KEY, t INT, amount INT)")
    db.execute("CREATE TABLE late(id TEXT PRIMARY KEY)")
    pos = reads = 0
    watermark = float("-inf")
    while pos < len(events):
        key, t, arrival, amount = events[pos]
        reads += 1
        watermark = max(watermark, t - 2)
        if key == "C" and crash == "early":
            pos += 1  # Сбой сразу после преждевременного подтверждения.
            continue
        with db:
            if t < 0 and watermark >= grace:
                db.execute("INSERT INTO late VALUES (?) ON CONFLICT(id) DO NOTHING",
                           (key,))
            else:
                db.execute("""INSERT INTO sales VALUES (?, ?, ?)
                              ON CONFLICT(id) DO NOTHING""", (key, t, amount))
        if key == "C" and crash == "after":
            crash = None  # Восстановим позицию, не отменяя успешную запись.
            continue
        pos += 1
    value = db.execute("SELECT sum(amount) FROM sales WHERE t < 0").fetchone()[0]
    late = db.execute("SELECT count(*) FROM late").fetchone()[0]
    db.close()
    return value, reads, late


batch = sum(a for _, t, _, a in events if t < 0)
print("Пакетный итог", batch)
for grace, crash in [(0, None), (3, None), (3, "after"), (3, "early")]:
    print(grace, crash or "без сбоя", *run(grace, crash))
assert run(3, "after") == (batch, 4, 0)
assert run(0, None) == (400, 3, 1)
assert run(3, "early") == (400, 3, 0)
