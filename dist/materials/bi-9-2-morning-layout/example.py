import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
limit = 90
for row in rows:
    fact, plan = int(row["fact"]), int(row["plan"])
    assert fact == int(row["order_a"]) + int(row["order_b"])
    below = 100 * fact < limit * plan
    share = f"{100 * fact / plan:.1f}%".replace(".", ",")
    print(row["store"], share, "К плану", fact - plan, "Проверить", below)
