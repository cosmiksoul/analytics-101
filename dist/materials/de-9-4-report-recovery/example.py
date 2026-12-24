import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import closing

control = {1082: 2040, 1017: 0, 1068: 4460}
parts = {"north", "south", "web"}

def prepare(db, rows):
    if {p for p, _, _ in rows} != parts or len(rows) != len(parts):
        return "incomplete"
    values = {i: amount for _, i, amount in rows}
    if len(values) != len(rows) or values != control:
        return "bad keys or amounts"
    total = sum(values.values())
    assert total == 6500
    with db:
        db.execute("insert into versions values (2,'2026-03-12',?)", (total,))
    return "ready"

def switch(db, old, new):
    with db:
        cur = db.execute("update active set rev=? where rev=?", (new, old))
        if cur.rowcount != 1:
            raise ValueError("another release")

def read(path):
    with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as ro:
        return ro.execute("select cut, amount from report").fetchone()

with TemporaryDirectory() as tmp:
    path = Path(tmp) / "training.sqlite"
    with closing(sqlite3.connect(path)) as db:
        db.execute("pragma foreign_keys=on")
        db.executescript("""
        create table versions(rev int primary key, cut text, amount int);
        insert into versions values (1,'2026-03-11',9360);
        create table active(rev int references versions);
        insert into active values (1);
        create view report as select '2026-03-08' day, cut, amount
          from versions join active using(rev);
        """)
        good = [("north",1082,2040), ("south",1017,0), ("web",1068,4460)]
        wrong = [good[0], ("south",9999,0), good[2]]
        for rows in [good[:2], wrong, good]:
            print(prepare(db, rows), read(path))
            assert read(path)[1] == 9360
        for old, new, expected in [(1,2,6500), (2,1,9360)]:
            switch(db, old, new)
            print("active", new, read(path))
            assert read(path)[1] == expected
