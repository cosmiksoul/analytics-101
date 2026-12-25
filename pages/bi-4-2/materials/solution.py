import csv

with open("weeks.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for key, name in (("large", "Берег"), ("new", "Мост")):
    sales = [int(r[key]) for r in rows[1:]]
    base = sales[0]
    change = sales[-1] - base
    index = [round(100 * v / base, 2) for v in sales] if base else None
    print(name, change, "тыс. ₽", index if index else "нет индекса")

# По суммам «Берег» вырос со 102 до 106 тысяч, «Мост» с 2 до 5 тысяч. На рисунке приростов от общего нуля это +4 и +3 тысячи. На втором рисунке старт обоих равен 100. Конечные индексы 103,92 и 250 означают прибавку примерно 3,92% и 150%. Сравнение исключает 1–7 июня.
