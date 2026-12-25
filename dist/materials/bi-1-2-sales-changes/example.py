import csv

with open("daily.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
sales = {(r["cut"], r["day"]): int(r["sales"]) for r in rows}
assert len(sales) == len(rows)
days = sorted({r["day"] for r in rows})
old, new = "09", "10"

change = 0
for day in days:
    diff = sales[new, day] - sales[old, day]
    print(day, diff)
    change += diff

def total(cut):
    return sum(sales[cut, d] for d in days)

print(total(old), total(new), change)
assert change == total(new) - total(old)
