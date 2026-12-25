from csv import DictReader
from statistics import mean

with open("evenings.csv", encoding="utf-8") as f:
    rows = list(DictReader(f))
week = [int(r["week"]) for r in rows[3:]]
for key in ["spike", "step"]:
    y = [int(r[key]) for r in rows]
    for pred in [[10]*5, y[2:7], week]:
        print(key, pred, mean(abs(a-b) for a, b in zip(y[3:], pred)))
