import csv
with open("sets.csv", encoding="utf-8") as file:
    weeks = list(csv.DictReader(file))

def count(row):
    return int(row["south"])

old = count(weeks[1])
new = count(weeks[-1])
print("Начало и конец, шт.", old, new)
print("Изменение, шт.", new - old)
if old:
    print("Изменение, %", round((new - old) / old * 100, 1))

# «Юг» продал 15–21 апреля на 10 наборов больше, чем 8–14 апреля. Было 70, стало 80, прирост около 14,3%. Для отчёта подойдёт «Проданные наборы по неделям, шт.». Рядом останется строка «Юг · 15–21 к 8–14 апреля 2026 года».
