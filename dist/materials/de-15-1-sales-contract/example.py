import csv
import sqlite3
from pathlib import Path

folder = Path(__file__).resolve().parent
def read(name):
    with (folder / name).open(encoding="utf8", newline="") as f:
        return list(csv.reader(f))[1:]

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(order_id INTEGER PRIMARY KEY, day TEXT, amount INTEGER);
CREATE TABLE events(order_id INTEGER, status TEXT, changed_at TEXT,
                    PRIMARY KEY(order_id, changed_at));
""")
db.executemany("INSERT INTO orders VALUES(?,?,?)", read("orders.csv"))
db.executemany("INSERT INTO events VALUES(?,?,?)", read("events-12.csv"))
sql = (folder / "reference.sql").read_text(encoding="utf8")
def snapshot(cut):
    return db.execute(sql, {"cutoff": f"2026-03-{cut} 00:00:00"}).fetchall()

for cut in ("09", "10", "12"):
    rows = snapshot(cut)
    expected = [(d,int(n),int(p),int(s)) for k,d,n,p,s in read("expected.csv") if k==cut]
    assert rows == expected
    print(cut, "марта · шестое", *rows[0][1:], "всего", sum(r[3] for r in rows))

db.execute("INSERT INTO orders VALUES(0,'2026-03-05',100)")
db.execute("INSERT INTO events VALUES(0,'created','2026-03-05 01:00:00')")
db.execute("INSERT INTO events VALUES(0,'paid','2026-03-09 00:00:00')")
assert snapshot("09")[0][-1] == 0 and snapshot("10")[0][-1] == 100
db.close()
