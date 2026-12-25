import csv

with open("minutes.csv", encoding="utf-8") as file:
    letter, screen = list(csv.DictReader(file))

def cost(method, days):
    return int(method["once"]) + days * int(method["daily"])

screen["daily"] = 2
for d in [20, 45, 46]:
    print(d, "Письма", cost(letter, d), "Экран", cost(screen, d))
for d in range(1, 366):
    if cost(screen, d) < cost(letter, d):
        print("Первая смена с экономией", d)
        break
else:
    print("За год экономии нет")

# К 09:05 управляющий за минуту называет точку с минимальным выполнением плана ниже 90% и находит её заказы. При отсутствии файла он сообщает о пропуске и ждёт данных. За сезон письма с приложением займут 80 минут, экран — 130. На 45-е утро затраты сравняются, на 46-е начнётся экономия. За 20 смен одна лишь экономия времени аналитика разработку не оправдывает.
