import csv
cutoff = "2026-07-01"
def june(day):
    return "2026-06-01" <= day < "2026-07-01"

active, payments = {}, {}
with open("events.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        key = row["order"]
        amount = int(row["amount"])
        paid = row["paid"]
        cancelled = row["cancelled"]
        if paid and paid < cutoff:
            if june(row["created"]) and not (cancelled and cancelled < cutoff):
                active[key] = amount
            if june(paid):
                payments[key] = amount
for name, data in [("Заказы", active), ("Оплаты", payments)]:
    print(name, *data, "Итого", sum(data.values()))
for key in ["802", "803"]:
    print(key, "заказы и оплаты, ₽", active.get(key, 0), payments.get(key, 0))

# «Стоимость оплаченных заказов июня» — сумма в рублях по дате оформления и последнему статусу «оплачен», история заказов, руководитель продаж. На 1 июля это 1 700 ₽. «Успешные июньские оплаты» — рубли за успешные платежи по дате операции до возвратов, журнал платежей, старший кассир. Получится 2 400 ₽. В обоих расчётах № 802 даёт ноль, № 803 даёт 500 ₽. На 2 июля только для управляющего № 802 добавит 900 ₽, а № 803 выбудет. Новый итог 2 100 ₽.
