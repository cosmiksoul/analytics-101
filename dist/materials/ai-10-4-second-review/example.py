import csv

with open("pairs.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for field, price in (("second", 6), ("rule", 5)):
    pairs = [(int(r["first"]), int(r[field])) for r in rows]
    fixed = pairs.count((0, 1))
    spoiled = pairs.count((1, 0))
    before = sum(x for x, y in pairs)
    after = sum(y for x, y in pairs)
    assert after - before == fixed - spoiled
    print(field, fixed, spoiled, after, price * len(rows))
