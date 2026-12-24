import csv
import io
import json
import sqlite3
from tempfile import TemporaryDirectory
from pathlib import Path

cfg = json.loads(Path("resources.json").read_text(encoding="utf-8"))
batch = b"order_id,paid_rub\n1082,2040\n1017,2860\n1068,4460\n"


def transform(body):
    rows = list(csv.DictReader(io.StringIO(body.decode())))
    assert len(rows) == len({row["order_id"] for row in rows}) == 3
    return sum(int(row["paid_rub"]) for row in rows)


if __name__ == "__main__":
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE mart(day TEXT, cut TEXT, total INT, PRIMARY KEY(day,cut))")
    with TemporaryDirectory() as folder:
        obj = Path(folder) / cfg["bucket"] / cfg["key"]
        obj.parent.mkdir(parents=True)
        obj.write_bytes(batch)
        for stop in [True, False, False]:
            value = transform(obj.read_bytes())
            if not stop:
                with db:
                    db.execute("""INSERT INTO mart VALUES (?,?,?)
                                  ON CONFLICT(day,cut) DO UPDATE SET total=excluded.total""",
                               (cfg["day"], cfg["cut"], value))
            print("Вход", obj.exists(), "витрина",
                  db.execute("SELECT count(*),sum(total) FROM mart").fetchone())
        assert db.execute("SELECT total FROM mart").fetchall() == [(9360,)]
    db.close()
