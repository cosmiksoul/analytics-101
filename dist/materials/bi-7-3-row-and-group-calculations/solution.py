import csv
from collections import defaultdict

threshold = 1100
orders = defaultdict(int)
with open("promo.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        key = row["store"], row["order"]
        orders[key] += int(row["qty"]) * int(row["price"])

discounts = {}
for key, total in orders.items():
    discounts[key] = total // 10 if total >= threshold else 0
    print(*key, total, discounts[key])
print("Скидки, ₽", sum(discounts.values()))
for shop in sorted({s for s, n in orders}):
    correct = sum(v for (s,n),v in discounts.items() if s == shop)
    gross = sum(v for (s,n),v in orders.items() if s == shop)
    wrong = gross // 10 if gross >= threshold else 0
    print(shop, "по чекам", correct, "по магазину", wrong)

# Только № 801 преодолел 1 100 ₽. Его скидка 120 ₽, у № 802 и № 804 ноль. Север даёт 120 ₽, Юг ноль, сеть 120 ₽. Проверка по обороту магазинов даст Северу 210 ₽ и Югу ноль. В тесте сравните свёрнутый Север с суммой 120 + 0 из двух чеков. Лишние 90 ₽ укажут на повторную проверку порога уже после объединения.
