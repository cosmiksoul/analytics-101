import csv

with open("periods.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
totals = []
for m in ("5", "6"):
    window = [r for r in rows if r["month"] == m and int(r["end"]) < 8]
    days = sum(int(r["end"]) - int(r["start"]) + 1 for r in window)
    totals.append(sum(int(r["orders"]) for r in window))
    print("Месяц", m, "дней", days, "заказов", totals[-1])
print("Изменение", totals[1] - totals[0])

# Берём 1–7 мая до 00:00 8 мая и 1–7 июня до 00:00 8 июня. В каждом окне семь дней и 490 заказов. Изменение нулевое. Совпадение недельной суммы ничего не говорит об очередях внутри дня.
