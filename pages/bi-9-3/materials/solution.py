import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
point = "Восток"
row = next(r for r in rows if r["store"] == point)
fact, plan = int(row["fact"]), int(row["plan"])
share = f"{100 * fact / plan:.1f}".replace(".", ",").removesuffix(",0")
wide = [point, "20 мая", f"{fact} тыс. ₽", f"{share}% плана"]
narrow = [point, "20 мая", f"{share}% плана", f"{fact} тыс. ₽"]
missing = [item for item in wide if item not in narrow]
print("Широкий", *wide)
print("Узкий", *narrow)
print("Потеряно", missing)
print("Файлы", len(rows), "из 3")
print("План", plan, "Заказы", row["order_a"], row["order_b"], "тыс. ₽")
print("Ниже 90%", fact * 100 < 90 * plan)

# Восток, 20 мая 2026 года. К 09:00 21 мая получены все три файла. Два оплаченных заказа на 75 и 45 тысяч рублей дали 120 тысяч при плане 110 тысяч. Выполнено 109,1%, порог 90% пройден. После возврата остаются Восток и тот же день. Сохраните рядом единицы и название основания процента.
