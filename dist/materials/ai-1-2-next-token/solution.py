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

# Шанс числа 29 вырастет с 6 / 10 до 36 / 44, то есть с 60% до 81,82%. Сначала 0,15 попадает на участок числа 44. После возведения весов в квадрат этот участок заканчивается на 4 / 44. Метка переходит к 29.
