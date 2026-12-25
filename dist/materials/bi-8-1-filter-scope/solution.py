import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
page = [r for r in rows if r["store"] == "Юг"]
chart = [r for r in page if r["category"] == "Кофе"]
for name, data in [("График", chart), ("Обзор", page), ("Реестр", page)]:
    print(name, len(data), [r["order"] for r in data])
print("После сброса", [len(rows)] * 3)

# График покажет один заказ № 88. В обзоре и в реестре по три заказа, № 86, 87 и 88. Сброс вернёт по восемь во все три места.
