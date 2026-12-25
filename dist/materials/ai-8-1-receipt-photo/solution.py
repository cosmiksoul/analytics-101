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

# В строке 2 варианта D учли одну упаковку вместо двух. Сумма уменьшилась на 90 рублей. В строке 5 вычли скидку 30 рублей вместо 120. Итог вырос на те же 90 рублей, поэтому ошибки скрыли друг друга. В E не видна скидка. Подойдёт просьба «Пожалуйста, переснимите строку „Скидка“ целиком, с подписью и суммой. Платёжные данные можно закрыть». Строка 5 занимает полосу от 160 до 200 по вертикали.
