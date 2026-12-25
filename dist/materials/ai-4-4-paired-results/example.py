import csv

with open("pairs.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def changes(column):
    delta = {r["id"]: int(r[column]) - int(r["a"]) for r in rows}
    for v in (1, -1, 0):
        print(v, [i for i, d in delta.items() if d == v])
    print("Изменение, п. п.", 100 * sum(delta.values()) / len(delta))
changes("b1")
