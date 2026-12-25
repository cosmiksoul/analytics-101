from csv import DictReader
from math import ceil, inf

def read(name):
    with open(name, encoding="utf-8") as f:
        return list(DictReader(f))

def error(row):
    return abs(int(row["actual"]) - int(row["pred"]))

scores = sorted(map(error, read("cal.csv")))
rank = ceil((len(scores) + 1) * 80 / 100)
q = (scores + [inf])[rank - 1]
week = read("week.csv")
print(scores, rank, q, 2*q)
print(sum(error(r) <= q for r in week) / len(week))
