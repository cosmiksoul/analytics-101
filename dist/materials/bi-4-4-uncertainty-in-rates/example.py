import csv
from math import sqrt

def wilson(x, n):
    z = 1.96
    p = x / n
    d = 1 + z**2 / n
    center = (p + z**2 / (2*n)) / d
    half = z * sqrt(p*(1-p)/n + z**2/(4*n**2)) / d
    return max(0, center-half), min(1, center+half)

with open("complaints.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        n = int(row["clients"])
        x = int(row["complaints"])
        if n == 0:
            print(row["store"], "нет клиентов")
            continue
        low, high = wilson(x, n)
        print(row["store"], f"{x/n:.1%}", f"{low:.1%} … {high:.1%}")
