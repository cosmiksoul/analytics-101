import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE src(id INTEGER PRIMARY KEY, updated_at INTEGER NOT NULL, status TEXT NOT NULL);
CREATE TABLE dst(id INTEGER PRIMARY KEY, updated_at INTEGER NOT NULL, status TEXT NOT NULL);
CREATE TABLE state(t INTEGER NOT NULL, k INTEGER NOT NULL);
INSERT INTO state VALUES (-1,0);
INSERT INTO src VALUES
 (1082,20,'created'), (1017,100,'paid'), (1068,100,'paid');
""")

def position():
    return db.execute("SELECT t,k FROM state").fetchone()

def sync(overlap=0):
    high = position()
    cursor = (high[0]-overlap, 0) if overlap else high
    read = []
    while True:
        row = db.execute("""
            SELECT updated_at,id,status FROM src
            WHERE (updated_at,id) > (?,?)
            ORDER BY updated_at,id LIMIT 1
        """, cursor).fetchone()
        if row is None:
            return read
        t, k, status = row
        cursor = t, k
        high = max(high, cursor)
        with db:
            db.execute("""
                INSERT INTO dst(id,updated_at,status) VALUES (?,?,?)
                ON CONFLICT(id) DO UPDATE SET
                    updated_at=excluded.updated_at, status=excluded.status
                WHERE excluded.updated_at > dst.updated_at
            """, (k, t, status))
            db.execute("UPDATE state SET t=?,k=?", high)
        read.append(k)

def diff():
    source = {k: (t, status) for k, t, status in db.execute("SELECT * FROM src")}
    target = {k: (t, status) for k, t, status in db.execute("SELECT * FROM dst")}
    return sorted(k for k in source.keys() | target.keys()
                  if source.get(k) != target.get(k))

print("Первый проход:", sync(), position())
assert position() == (100, 1068) and diff() == []
with db:
    db.execute("UPDATE src SET updated_at=75,status='paid' WHERE id=1082")
for width in (0, 20, 25, 30):
    print("Окно:", width, "прочитали:", sync(width), "расхождения:", diff())
    assert diff() == ([1082] if width < 25 else [])
assert position() == (100, 1068)
