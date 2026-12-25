import csv

minute = 2
with open("shifts.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        calls = int(row["first"]) + int(row["extra"])
        total = calls * int(row["rate"])
        total += minute * int(row["minutes"])
        solved = int(row["solved"])
        price = total / solved if solved else None
        shown = round(price, 2) if price is not None else "нет оценки"
        print(row["plan"], total, shown)
import csv

minute = 3
with open("shifts.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        calls = int(row["first"]) + int(row["extra"])
        total = calls * int(row["rate"])
        total += minute * int(row["minutes"])
        solved = int(row["solved"])
        price = total / solved if solved else None
        shown = round(price, 2) if price is not None else "нет оценки"
        print(row["plan"], total, shown)

# При двух рублях А тратит 280 / 80 = 3,50 рубля на решение, Б — 355 / 90, около 3,94. При трёх рублях у А выходит 4,50, у Б около 4,17. По одному вызову мы оба раза выбрали бы А.
