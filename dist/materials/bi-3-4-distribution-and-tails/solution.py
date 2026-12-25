import csv
from statistics import median

with open("deliveries.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for name in ("Утро", "Вечер"):
    minutes = [int(r["minutes"]) for r in rows if r["shift"] == name]
    print(name, "всего", len(minutes), "от часа", sum(m >= 60 for m in minutes),
          "дольше часа", sum(m > 60 for m in minutes))

# Утром по обоим правилам 0 из 8. Вечером не менее часа ждали 2 из 8, дольше часа только 1 из 8. Сохраните точки для отдельных доставок или гистограммы с границей 60 и подпишите частоты. Проверьте очередь на сборку, маршруты и повторяемость задержек.
