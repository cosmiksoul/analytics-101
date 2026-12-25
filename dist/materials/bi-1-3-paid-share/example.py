import csv

with open("daily.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["cut"] == "10"]
counts = [(int(r["paid"]), int(r["orders"])) for r in rows]
paid = sum(p for p, n in counts)
orders = sum(n for p, n in counts)
shares = [p / n for p, n in counts if n > 0]

if orders:
    print(paid, orders)
    print(f"По заказам {paid / orders:.2%}")
    print(f"По дням {sum(shares) / len(shares):.2%}")
else:
    print("Нет заказов")
