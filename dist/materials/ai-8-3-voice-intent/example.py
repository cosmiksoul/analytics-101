import csv

with open("variants.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def distance(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        curr = [i]
        for j, y in enumerate(b, 1):
            curr.append(min(prev[j] + 1, curr[j-1] + 1,
                            prev[j-1] + (x != y)))
        prev = curr
    return prev[-1]

for r in rows:
    a = r["reference"].split()
    steps = distance(a, r["hypothesis"].split())
    print(r["id"], steps, f"{steps / len(a):.1%}", r["intent"], r["order"])
