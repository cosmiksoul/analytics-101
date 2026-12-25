import csv

with open("pairs.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

diff = []
for key in sorted({r["pair"] for r in rows}):
    rate = {r["arm"]: 100*int(r["cancel"])/int(r["n"])
            for r in rows if r["pair"] == key}
    diff.append(rate["B"] - rate["A"])
print(diff, sum(x > 0 for x in diff))
print(sum(diff)/len(diff))
