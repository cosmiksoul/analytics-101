import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
page = [r for r in rows if r["store"] == "Север"]
chart = [r for r in page if r["category"] == "Чай"]
for name, data in [("График", chart), ("Обзор", page), ("Реестр", rows)]:
    print(name, len(data), [r["order"] for r in data])
