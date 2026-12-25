import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for hour in (12, 14, 16):
    seen = [r for r in rows if int(r["reviewed"]) <= hour]
    good = sum(int(r["solved"]) for r in seen)
    unknown = len(rows) - len(seen)
    print(hour, len(seen), good,
          100 * good / len(rows),
          100 * (good + unknown) / len(rows))
