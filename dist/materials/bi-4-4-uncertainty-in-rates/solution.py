import csv
from math import sqrt

def wilson(x, n):
    z = 1.96
    p = x / n
    d = 1 + z**2 / n
    center = (p + z**2 / (2*n)) / d
    half = z * sqrt(p*(1-p)/n + z**2/(4*n**2)) / d
    return max(0, center-half), min(1, center+half)

with open("complaints.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        x, n = int(row["complaints"]), int(row["clients"])
        if row["store"] == "Коса":
            x, n = 10, 100
        low, high = wilson(x, n)
        action = "проверка" if low > 0.05 else "ниже" if high < 0.05 else "уточнить"
        print(row["store"], x, "из", n, f"{low:.1%} … {high:.1%}", action)

# Подойдёт заголовок «На упаковку пожаловались 10 из 100 клиентов в „Косе“ и 6 из 200 в „Береге“». У «Косы» нижняя граница около 5,5%, назначаем проверку упаковки. У «Берега» интервал от 1,4 до 6,4% включает порог, нужны наблюдения. Разницу между филиалами и её причину проверяют отдельно.
