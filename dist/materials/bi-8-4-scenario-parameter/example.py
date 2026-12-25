import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
threshold = 1000
fact = scenario = 0
for row in rows:
    amount = int(row["amount"])
    discount = amount // 10 if amount >= threshold else 0
    if discount:
        print(row["order"], discount)
    fact += amount
    scenario += amount - discount
print("Факт", fact, "Сценарий", scenario, "Скидки", fact - scenario)
