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

# За показатель «Стоимость оплаченных заказов июня» отвечает руководитель продаж. По истории заказов он отбирает оформленные в июне заказы со статусом «оплачен». На начало 1 июля их стоимость равна 1 700 ₽. За «Сумму успешных платежей за июнь» отвечает старший кассир. По дате операции в журнале платежей до вычета возвратов получается 2 400 ₽. В обоих расчётах № 802 даёт ноль, № 803 — 500 ₽. К утру 2 июля у управляющего добавятся 900 ₽ за № 802 и выпадут 500 ₽ за № 803. Получится 2 100 ₽. У кассира останутся прежние 2 400 ₽.
