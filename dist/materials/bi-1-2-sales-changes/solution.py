import csv

with open("daily.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
sales = {(r["cut"], r["day"]): int(r["sales"]) for r in rows}
assert len(sales) == len(rows)
days = sorted({r["day"] for r in rows})
old, new = "09", "12"

change = 0
for day in days:
    diff = sales[new, day] - sales[old, day]
    print(day, diff)
    change += diff

def total(cut):
    return sum(sales[cut, d] for d in days)

print(total(old), total(new), change)
assert change == total(new) - total(old)

with open("orders.csv", encoding="utf-8") as file:
    for r in csv.DictReader(file):
        if r["day"] == "2026-03-08":
            delta = int(r["amount"]) * (
                (r["s12"] == "paid") - (r["s09"] == "paid"))
            if delta:
                print(r["order_id"], delta)

# За 6 марта продажи снизились на 5 720 ₽, за 7 марта остались прежними, за 8 марта выросли на 1 600 ₽. Оплата № 1068 добавила 4 460 ₽, отмена № 1017 уменьшила сумму на 2 860 ₽. Сверим итог двумя способами. По дням получаем −5 720 + 0 + 1 600 = −4 120 ₽. По двум срезам выходит столько же, 45 000 − 49 120 = −4 120 ₽.
