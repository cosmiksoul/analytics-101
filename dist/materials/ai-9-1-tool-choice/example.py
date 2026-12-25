import csv
import json
from datetime import date, timedelta

with open("terms.json", encoding="utf-8") as file:
    rule = json.load(file)
with open("pickup.csv", encoding="utf-8") as file:
    rows = {r["order"]: r for r in csv.DictReader(file)}

def pickup(number):
    row = rows.get(number)
    if row is None:
        return "Нужна сверка"
    if row["status"] != "готов":
        return row["status"]
    start = date.fromisoformat(row["arrival"])
    last = start + timedelta(days=rule["days"] - 1)
    return f'Готов, забрать до {rule["close"]} {last:%d.%m}'

for order in ("2401", "2402"):
    print(order, pickup(order))
