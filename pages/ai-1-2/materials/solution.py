import csv

with open("weights.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def choose(column, temperature, draw):
    weights = [int(r[column]) ** (1 / temperature) for r in rows]
    total = sum(weights)
    stop = draw * total
    end = 0
    for row, weight in zip(rows, weights):
        end += weight
        if stop < end:
            return row["token"]

for t in (1, 0.5):
    weights = [int(r["second"]) ** (1 / t) for r in rows]
    print(t, round(100 * weights[1] / sum(weights), 2),
          choose("second", t, 0.15))

# При температуре 1 вероятность выбрать 29 равна 6 / 10, или 60%. Метка 0,15 попадает на первый участок, поэтому выпадает 44. При температуре 0,5 веса возводят в квадрат. Первый участок заканчивается на 4 / 44, и та же метка попадает уже на второй. Выпадает 29. Вероятность этого ответа выросла до 36 / 44, или примерно 81,82%.
