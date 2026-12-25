import csv
from decimal import Decimal

with open("stores.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for size in ("Все", "60", "240"):
    group = [r for r in rows if size == "Все" or r["area_m2"] == size]
    group.sort(key=lambda r: int(r["staff"]))
    left, right = group[0], group[-1]
    change = Decimal(right["actual"]) - Decimal(left["actual"])
    print(size, left["store"], right["store"], change)
