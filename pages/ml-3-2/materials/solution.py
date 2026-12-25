import csv
from math import sqrt

with open("shifts.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
a = [int(r["minutes"]) for r in rows if r["shift"] == "A"]
b = [int(r["minutes"]) for r in rows if r["shift"] == "B"]

def cost(times, t, buyer, courier):
    return sum(max((x-t)*buyer, (t-x)*courier) for x in times)

from statistics import median, mean

value, t = min((cost(a, k, 2, 1), k) for k in range(61))
print("A", t, value)
for k in [t, median(a), mean(a)]:
    print("B", k, cost(b, k, 2, 1))
