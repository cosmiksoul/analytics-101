import csv

with open("readings.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def compare(r):
    subtotal = (int(r["flask"]) + int(r["battery_qty"]) * int(r["price"])
                + int(r["delivery"]))
    if not r["discount"]:
        return "Не видна скидка", r["total"]
    expected = subtotal - int(r["discount"])
    if not r["total"]:
        return "Только расчёт", expected
    return "Прочитано минус расчёт", int(r["total"]) - expected

for row in rows[:3]:
    print(row["scan"], compare(row))
