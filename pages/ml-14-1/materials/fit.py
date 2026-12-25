import csv
from statistics import mean

def read(path):
    with open(path, encoding="utf-8") as f:
        return [(float(r["km"]), float(r["min"])) for r in csv.DictReader(f)]

def train(rows, rate=4):
    return mean(y - rate*x for x, y in rows)

def predict(rows, base, rate=4):
    return [base + x*rate for x, _ in rows]
