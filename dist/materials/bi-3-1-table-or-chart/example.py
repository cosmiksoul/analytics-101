import csv
from decimal import Decimal

with open("stores.csv", encoding="utf-8") as file:
    rows = []
    for row in csv.DictReader(file):
        gap = Decimal(row["actual"]) - Decimal(row["plan"])
        rows.append((gap, row["store"]))

for gap, name in sorted(rows):
    print(name, f"{gap:+.2f}")
