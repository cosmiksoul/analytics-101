import csv
from decimal import Decimal, ROUND_HALF_UP

with open("pickup.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
total = sum(int(r["orders"]) for r in rows)
labels = []
for r in rows:
    share = Decimal(r["orders"]) * 100 / total
    label = share.quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    labels.append(label)
    print(r["channel"], share, "→", label)
print("Сумма подписей, %", sum(labels))
print("Доля всех заказов, %", Decimal(total) * 100 / total)
