import csv

with open("channels.csv", encoding="utf-8") as file:
    first = next(csv.DictReader(file))
a, b = int(first["web"]), int(first["total"])
c, d = 12, 48
print("Сайт, тыс. ₽", a, c)
print("Доля, %", 100*a/b, 100*c/d)
print("Обе недели, %", round(100*(a+c)/(b+d), 3))

# На первом эскизе продажи сайта падают с 16 до 12 тысяч, на втором доля растёт с 20 до 25%. В подписи укажите, что весь магазин сократил продажи с 80 до 48 тысяч. Итог сайта за две недели равен 28 / 128, или 21,875%.
