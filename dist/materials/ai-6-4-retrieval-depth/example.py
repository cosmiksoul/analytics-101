import csv

with open("ranking.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
with open("lengths.csv", encoding="utf-8") as file:
    cost = {r["id"]: int(r["tokens"]) for r in csv.DictReader(file)}

for k in range(1, 6):
    hits = complete = total = 0
    lengths = []
    for row in rows:
        top = row["rank"][:k]
        need = set(row["need"])
        total += len(need)
        hits += len(need & set(top))
        complete += need <= set(top)
        lengths.append(sum(cost[key] for key in top))
    print(k, f"{hits}/{total}", f"{complete}/{len(rows)}", sum(lengths))
