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
    print(t, choose("first", t, 0.65))
