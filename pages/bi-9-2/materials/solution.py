import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
limit = 100
for row in rows:
    fact, plan = int(row["fact"]), int(row["plan"])
    assert fact == int(row["order_a"]) + int(row["order_b"])
    below = 100 * fact < limit * plan
    share = f"{100 * fact / plan:.1f}%".replace(".", ",")
    print(row["store"], share, "К плану", fact - plan, "Проверить", below)
    if below:
        print("Заказы, тыс. ₽", row["order_a"], row["order_b"])

# Север с 84%, заказы на 40 и 44 тысячи рублей. Юг выполнил ровно 100% и не проходит строгое условие. Годовое сравнение можно убрать. Если вместо выполнения плана останется только факт, выбрать магазин по правилу уже нельзя. Дату, полноту поставки и путь к заказам сохраняем.
