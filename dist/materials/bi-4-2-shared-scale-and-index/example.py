import csv

with open("weeks.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for key, name in (("small", "Коса"), ("large", "Берег"), ("new", "Мост")):
    sales = [int(r[key]) for r in rows]
    base = sales[0]
    change = sales[-1] - base
    index = [round(100 * v / base, 2) for v in sales] if base else None
    print(name, change, "тыс. ₽", index if index else "нет индекса")
