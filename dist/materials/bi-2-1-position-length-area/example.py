import csv
from math import sqrt

with open("sales.csv", encoding="utf-8") as file:
    sales = {r["store"]: int(r["sales_k"]) for r in csv.DictReader(file)}

for name, amount in sales.items():
    ratio = amount / sales["Пруд"]
    radius = 10 * sqrt(ratio)
    print(name, round(radius, 2), round((radius / 10) ** 2, 2))
