import csv
from statistics import mean

with open("new.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
baseline, delta = [], []
for r in rows:
    km, y = float(r["km"]), int(r["minutes"])
    baseline.append(abs(y - 29))
    delta.append(y - (22 if km < 3 else 38))
a, b = mean(baseline), mean(map(abs, delta))
print("MAE:", a, b)
print("Сильная недооценка:", [r['order_id'] for r, d in zip(rows, delta) if d > 15])
print("Заменить правило:", b < a and max(delta) <= 15)

# Модель точнее в среднем, но у ближнего адреса № 504 она занизила срок на 18 минут. У самой длинной поездки № 505 недооценка равна ровно 15 минутам. Это допустимая граница. По согласованным условиям оставляем прежнее правило и исследуем задержку на коротком маршруте.
