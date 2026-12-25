import csv

with open("daily.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["cut"] == "12"
            and r["day"] in ("2026-03-06", "2026-03-08")]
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

# В первый день оплачено 4 из 8, во второй 2 из 3. Из общего набора выбираем одну из 11 покупок. Доля равна 6 / 11 ≈ 54,55%. При равновероятном выборе дня получаем (1/2 + 2/3) / 2 ≈ 58,33%. День с большей долей и меньшим числом заказов получил больший вес, чем раньше.
