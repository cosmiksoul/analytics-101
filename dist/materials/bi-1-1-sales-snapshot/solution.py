import csv

before = after = 0
with open("orders.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        if row["day"] != "2026-03-08":
            continue
        amount = int(row["amount"])
        old = amount if row["s10"] == "paid" else 0
        new = amount if row["s12"] == "paid" else 0
        before += old
        after += new
        if new != old:
            print(row["order_id"], new - old)
print(before, after, after - before)

# На начало 10 марта продажи за 8 марта составляли 9 360 ₽, а на начало 12 марта — 6 500 ₽. Заказ № 1017 на 2 860 ₽ отменили 11 марта. В журнале нет банковских операций, поэтому дата возврата неизвестна.
