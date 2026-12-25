import csv
from statistics import median

with open("deliveries.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for name in ("Утро", "Вечер"):
    minutes = [int(r["minutes"]) for r in rows if r["shift"] == name]
    late = sum(m > 45 for m in minutes)
    print(name, len(minutes), sum(minutes) / len(minutes), median(minutes), late)
