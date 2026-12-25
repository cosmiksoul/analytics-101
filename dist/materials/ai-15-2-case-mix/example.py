import csv

with open("mix.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def score(weights, results):
    total = sum(int(r["n"+weights]) for r in rows)
    value = 0
    for r in rows:
        share = int(r["n"+weights]) / total
        rate = int(r["y"+results]) / int(r["n"+results])
        value += share * rate
    return round(100 * value, 2)

for w, r in [("0","0"), ("1","1"), ("0","1"), ("1","0")]:
    print(w, r, score(w, r))
