import csv
from statistics import median

with open("deliveries.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for name in ("Утро", "Вечер"):
    minutes = [int(r["minutes"]) for r in rows if r["shift"] == name]
    print(name, "всего", len(minutes), "от часа", sum(m >= 60 for m in minutes),
          "дольше часа", sum(m > 60 for m in minutes))

# Утром ни одна из восьми доставок не заняла часа. Вечером двое из восьми покупателей ждали не менее часа, 60 и 75 минут. Дольше часа ждал только второй. Покажите отдельные точки с подписями у границы 60 минут. Перед решением о найме проверьте время сборки, маршруты и то, повторяются ли задержки в другие дни.
