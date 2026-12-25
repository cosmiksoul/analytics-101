import csv

with open("stores.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def key(row):
    return int(row["sales_k"]), row["store"]

for order in (rows, sorted(rows, key=key)):
    print(" → ".join(row["store"] for row in order))
