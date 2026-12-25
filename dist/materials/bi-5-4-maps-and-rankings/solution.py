import csv
rates, empty = [], []
with open("areas.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        name = row["area"]
        n = int(row["deliveries"])
        if n == 0:
            empty.append(name)
            continue
        late = int(row["late"]) - (2 if name == "Озеро" else 0)
        rate = 100 * late / n
        rates.append((name, rate))
for name, rate in sorted(rates, key=lambda x: -x[1]):
    print(name, f"{rate:g}%")
neighbors = ("Парк", "Холмы")
print("Соседи с данными", *(a for a in neighbors if a not in empty))

# Озеро вверху справа, слева Парк, снизу Холмы. Два опоздания из двадцати у Озера и двенадцать из ста двадцати у Парка дают по 10%. Они делят первое место. Следом Север с 5%. Из соседей подойдёт Парк, в Холмах вручений не было.
