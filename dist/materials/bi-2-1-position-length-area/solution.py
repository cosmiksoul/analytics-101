import csv
from math import sqrt

with open("sales.csv", encoding="utf-8") as file:
    sales = {r["store"]: int(r["sales_k"]) for r in csv.DictReader(file)}

ratio = sales["Липа"] / sales["Пруд"]
print("Суммы", ratio, "Площади", (24 / 12) ** 2)
print("Радиус, мм", round(12 * sqrt(ratio), 2))

# Продажи отличаются вдвое, площади вчетверо. Замените 24 мм на 16,97 мм. На втором эскизе отложите от нуля полосы длиной 4 и 8 см с подписью «1 см соответствует 10 тыс. ₽».
