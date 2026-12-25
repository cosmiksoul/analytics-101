import csv

with open("weights.csv", encoding="utf-8") as file:
    weights = [int(r["hundredths"]) for r in csv.DictReader(file)]
with open("memory.csv", encoding="utf-8") as file:
    runs = list(csv.DictReader(file))

def quantize(x, step):
    return min(range(-100, 101, step), key=lambda y: abs(y - x))

def total(row, cache):
    packed = 400 * int(row["bits"]) // 8
    return packed + int(row["metadata"]) + 140 + cache

rounded = [quantize(x, 25) for x in weights]
error = sum(abs(x - y) for x, y in zip(weights, rounded))
print(rounded, error / len(weights) / 100)
for row in runs:
    print(row["bits"], total(row, 90))
