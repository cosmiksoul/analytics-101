import sqlite3
from collections import Counter
from core import run, visible, records, reference

expected = Counter((i,t) for k,i,t in records("manifest.csv") if k=="12")
received = Counter((i,t) for i,_,t in records("incident.csv"))
missing = expected - received
print("Пропуск", list(missing), "дубль", list(received - expected))
assert expected.total() == received.total() == 38

db = sqlite3.connect(":memory:")
run(db, "10")
before = visible(db)
for reason, options in [(ValueError, {"broken": True}),
                        (RuntimeError, {"interrupt": True})]:
    try:
        run(db, "12", partial=True, **options)
    except reason as error:
        print("Отказ", error)
    else:
        raise AssertionError("Ожидался отказ")
    assert visible(db) == before == reference("10")
    assert db.execute("SELECT cut FROM current_cut").fetchone() == ("10",)

changed = run(db, "12", partial=True)
after = visible(db)
assert after == reference("12") and before[:2] == after[:2]
assert changed == ["2026-03-08"]
assert run(db, "12", partial=True) == []
print("Обновили", *changed, "итог", sum(r[3] for r in after))
db.close()
