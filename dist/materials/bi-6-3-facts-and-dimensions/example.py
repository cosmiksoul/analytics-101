import csv
from collections import Counter

def read(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

lines = read("lines.csv")
catalog = [r for r in read("catalog.csv") if r["sku"] != "C1"]
catalog += [r for r in catalog if r["sku"] == "B1"]
joined = [r for r in lines for item in catalog if r["sku"] == item["sku"]]
counts = Counter(r["key"] for r in joined)
for row in lines:
    key = row["key"]
    print(key, counts[key])
for data in [lines, joined]:
    print("Строк и рублей", len(data), sum(int(r["amount"]) for r in data))
