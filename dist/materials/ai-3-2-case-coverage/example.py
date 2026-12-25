import csv

with open("groups.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

def report(rows):
    checked = ok = expected = total = 0
    for r in rows:
        n, passed, size = (int(r[k]) for k in ("checked", "ok", "month"))
        if not n:
            raise ValueError(r["group"])
        checked += n
        ok += passed
        expected += size * passed / n
        total += size
    print(round(ok * 100 / checked, 2), round(expected * 100 / total, 2))
report(rows)
