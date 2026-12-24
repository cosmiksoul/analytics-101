import sqlite3
from client import collect

for status, expected in [(400, 1), (429, 3)]:
    db = sqlite3.connect(":memory:")
    log = []
    def get(key):
        log.append(key)
        return status, "2", {}
    try:
        collect(db, get, pause=lambda s: None)
    except RuntimeError:
        assert log == ["start"] * expected
        assert db.execute("SELECT cursor FROM state").fetchone() == ("start",)
    else:
        raise AssertionError(status)
    db.close()

db = sqlite3.connect(":memory:")
wrong = {"orders": [[1017, 2860], [1017, 3000]], "next": "c1"}
try:
    collect(db, lambda key: (200, None, wrong))
except ValueError:
    assert db.execute("SELECT cursor FROM state").fetchone() == ("start",)
    assert db.execute("SELECT COUNT(*) FROM orders").fetchone() == (0,)
else:
    raise AssertionError("Разные суммы остались без проверки")
db.close()
print("Ограничение повторов и откат порции проверены.")
