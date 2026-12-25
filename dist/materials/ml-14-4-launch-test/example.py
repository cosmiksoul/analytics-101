import csv

with open("pairs.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

for arm in ("A", "B"):
    group = [r for r in rows if r["arm"] == arm]
    n = sum(int(r["n"]) for r in group)
    cancel = sum(int(r["cancel"]) for r in group)
    late = sum(int(r["late"]) for r in group)
    print(arm, n, 100*cancel/n, 100*late/n, late/n > .02)
