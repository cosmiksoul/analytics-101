import csv

with open("days.csv", encoding="utf-8") as file:
    rows = {r["day"]: r for r in csv.DictReader(file)}

today = int(rows["15.06"]["full"])
for name in ("14.06", "08.06", "План"):
    base = int(rows[name]["full"])
    diff = today - base
    pct = round(100 * diff / base, 2) if base else None
    hourly = base / int(rows[name]["hours"])
    print(name, diff, pct, "%", hourly, "заказов в час в базе")
