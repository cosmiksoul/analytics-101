import csv
from collections import Counter

def load(name):
    with open(name, encoding="utf-8") as file:
        data = list(csv.DictReader(file))
    print(name, len(data), sum(int(r["amount"]) for r in data))
    return Counter(r["order"] for r in data)

cash = load("receipts.csv")
report = load("report.csv")
keys = cash.keys() | report.keys()
for key in sorted(keys):
    if cash[key] != report[key]:
        print(key, "Касса", cash[key], "Отчёт", report[key])
