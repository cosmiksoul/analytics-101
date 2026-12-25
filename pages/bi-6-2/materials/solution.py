import csv
from collections import defaultdict

def read(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

def rest(name):
    return [r for r in read(name) if r["order"] != "701"]

orders, items, payments = map(rest, ["orders.csv", "items.csv", "payments.csv"])
print("Заказы", len({r["order"] for r in orders}))
print("Позиции", len({(r["order"], r["line"]) for r in items}))
print("Предметы", sum(int(r["qty"]) for r in items))
print("Платежи", len({r["payment"] for r in payments}))
print("Товары", sum(int(r["qty"]) * int(r["price"]) for r in items))
print("Поступления", sum(int(r["amount"]) for r in payments))

# Остаются два заказа, две позиции, четыре предмета и два платежа. Ключи — номер заказа, пара «заказ и строка», номер платежа. Стоимости в позициях дают 1 400 ₽, суммы операций в платежах тоже 1 400 ₽. Итог чека берём один раз из заказов. У № 702 и № 703 всего по одной позиции и по одному платежу, поэтому пары не размножаются.
