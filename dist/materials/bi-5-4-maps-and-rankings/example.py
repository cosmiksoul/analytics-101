import csv
rates, empty = [], []
with open("areas.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        name = row["area"]
        n = int(row["deliveries"])
        if n == 0:
            empty.append(name)
            continue
        rate = 100 * int(row["late"]) / n
        rates.append((name, rate))
for name, rate in sorted(rates, key=lambda x: -x[1]):
    print(name, f"{rate:g}%")
print("Нет наблюдений", *empty)
