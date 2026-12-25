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

for order in ("2403", "2404"):
    print(order, pickup(order))

# По заказу № 2403 журнал подтверждает, что посылка поступила 11 мая и готова к выдаче. День поступления уже входит в пять дней хранения. Остаётся прибавить четыре дня. Забрать заказ можно до 20:00 15 мая. По заказу № 2404 записи нет. Пока не уточним дату поступления, отсчитать пять дней не от чего.
