import csv

minute = 5
with open("shifts.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        calls = int(row["first"]) + int(row["extra"])
        total = calls * int(row["rate"])
        total += minute * int(row["minutes"])
        solved = int(row["solved"])
        price = total / solved if solved else None
        shown = round(price, 2) if price is not None else "нет оценки"
        print(row["plan"], total, shown)
