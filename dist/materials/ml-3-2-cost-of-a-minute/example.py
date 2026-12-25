import csv
from math import sqrt

with open("shifts.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
a = [int(r["minutes"]) for r in rows if r["shift"] == "A"]
b = [int(r["minutes"]) for r in rows if r["shift"] == "B"]

def cost(times, t, buyer, courier):
    return sum(max((x-t)*buyer, (t-x)*courier) for x in times)

for t in [22, 28, 30]:
    mae = sum(abs(x-t) for x in a) / len(a)
    rmse = sqrt(sum((x-t)**2 for x in a) / len(a))
    print(t, mae, round(rmse, 2), cost(a, t, 3, 1))
print("Расход и срок", min((cost(a, t, 3, 1), t) for t in range(61)))
