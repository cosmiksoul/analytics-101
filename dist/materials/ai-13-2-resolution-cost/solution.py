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

# При ставке 2 ₽ за минуту в смене А одно решение стоит 280 / 80 = 3,50 ₽, в смене Б — 355 / 90, примерно 3,94 ₽. Выгоднее А. При ставке 3 ₽ получаем 360 / 80 = 4,50 ₽ в смене А и 375 / 90, примерно 4,17 ₽, в смене Б. Теперь дешевле Б. По одной цене вызова мы оба раза выбрали бы А.
