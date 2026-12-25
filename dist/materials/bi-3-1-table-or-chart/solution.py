import csv
from decimal import Decimal

with open("stores.csv", encoding="utf-8") as file:
    rows = []
    for row in csv.DictReader(file):
        gap = Decimal(row["actual"]) - Decimal(row["plan"])
        rows.append((gap, row["store"]))

positive = sorted((g, n) for g, n in rows if g > 0)
for i, (gap, name) in enumerate(reversed(positive), 1):
    print(i, name, gap)
with open("stores.csv", encoding="utf-8") as file:
    leader = next(r for r in csv.DictReader(file) if r["store"] == positive[-1][1])
    print(leader["store"], leader["actual"], leader["plan"])

# В кратком списке покажите «Реку» с +4 000,00 ₽ и «Маяк» с +2 000,50 ₽. В подробностях «Реки» нужны продажи 80 000,00 ₽ и план 76 000,00 ₽. «Липа» третья с +0,05 ₽. Если отбирать после округления до тысяч, строка потеряется.
