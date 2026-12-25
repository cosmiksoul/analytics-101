import csv

with open("stock.csv", encoding="utf-8") as file:
    rows = {int(r["day"]): r for r in csv.DictReader(file)}

known = [int(r["sold"]) for r in rows.values() if r["sold"] != ""]
print("Коробок", sum(known), "дней с данными", len(known))
left, right = 14, 16
change = int(rows[right]["stock"]) - int(rows[left]["stock"])
print("Суток", right - left, "изменение", change)
