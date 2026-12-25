import csv

with open("judge.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def winner(row, order):
    return order[0] if row[order] == "L" else order[1]

for order in ("AB", "BA"):
    good = sum(winner(r, order) == r["gold"] for r in rows)
    print(order, good, "/", len(rows))

for r in rows:
    if winner(r, "AB") != winner(r, "BA"):
        print("Смена выбора", r["pair"])
