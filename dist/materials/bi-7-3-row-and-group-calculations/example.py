import csv
from collections import defaultdict

threshold = 1000
orders = defaultdict(int)
with open("promo.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        key = row["store"], row["order"]
        orders[key] += int(row["qty"]) * int(row["price"])

discounts = {}
for key, total in orders.items():
    discounts[key] = total // 10 if total >= threshold else 0
    print(*key, total, discounts[key])
print("Скидки, ₽", sum(discounts.values()))
