import csv

with open("stock.csv", encoding="utf-8") as file:
    rows = {int(r["day"]): r for r in csv.DictReader(file)}

friday = int(rows[14]["stock"]) + 5 - 11
rows[15]["sold"] = "11"
print("Четверг", rows[14]["sold"], rows[14]["stock"])
print("Пятница", rows[15]["sold"], friday)
print("Продано за неделю", sum(int(r["sold"]) for r in rows.values()))
print("Суббота", friday - int(rows[16]["sold"]))

# Для четверга оставьте 0 продаж и 58 коробок в запасе. Для пятницы поставьте столбец 11 и точку 52. Теперь можно соединить три соседних замера 58, 52 и 46. За семь дней продали 38 коробок. После шести субботних продаж осталось 46.
