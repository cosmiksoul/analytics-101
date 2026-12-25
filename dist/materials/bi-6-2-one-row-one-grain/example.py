import csv
from collections import defaultdict

def read(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

goods, paid = defaultdict(int), defaultdict(int)
for row in read("items.csv"):
    cost = int(row["qty"]) * int(row["price"])
    goods[row["order"]] += cost
for row in read("payments.csv"):
    paid[row["order"]] += int(row["amount"])
for row in read("orders.csv"):
    key = row["order"]
    print(key, row["total"], goods[key], paid[key])
