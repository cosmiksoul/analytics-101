import csv

with open("readings.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def compare(r):
    subtotal = (int(r["flask"]) + int(r["battery_qty"]) * int(r["price"])
                + int(r["delivery"]))
    if not r["discount"]:
        return "Не видна скидка", r["total"]
    expected = subtotal - int(r["discount"])
    if not r["total"]:
        return "Только расчёт", expected
    return "Прочитано минус расчёт", int(r["total"]) - expected

for row in rows[3:]:
    print(row["scan"], compare(row))
    print("Отличаются от A", [k for k in row
          if k != "scan" and row[k] != rows[0][k]])
print("Строка 5", (5 - 1) * 40, 5 * 40)

# В D неверно прочитаны строки 2 и 5. Вместо двух упаковок стоит одна, скидка занижена со 120 до 30. Разница нулевая из-за двух ошибок по 90. В E не видна скидка. «Пожалуйста, переснимите строку „Скидка“ целиком, с подписью и суммой. Платёжные данные можно закрыть». Для строки 5 это полоса по высоте от 160 до 200.
