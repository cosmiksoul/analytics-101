import csv
with open("sets.csv", encoding="utf-8") as file:
    weeks = list(csv.DictReader(file))

def count(row):
    return int(row["north"]) + int(row["south"])

old = count(weeks[0])
new = count(weeks[-1])
print("Начало и конец, шт.", old, new)
print("Изменение, шт.", new - old)
if old:
    print("Изменение, %", round((new - old) / old * 100, 1))
