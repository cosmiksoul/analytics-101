import csv
from collections import Counter

with open("marks.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

pairs = Counter((r["polina"], r["lev"]) for r in rows)
disputed = [r["id"] for r in rows if r["polina"] != r["lev"]]
print(dict(pairs))
print(disputed, len(rows) - len(disputed), "из", len(rows))
