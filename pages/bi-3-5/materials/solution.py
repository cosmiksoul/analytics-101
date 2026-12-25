import csv
from decimal import Decimal

with open("stores.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["store"] != "Порт"]

for size in ("Все", "60", "240"):
    group = [r for r in rows if size == "Все" or r["area_m2"] == size]
    group.sort(key=lambda r: int(r["staff"]))
    left, right = group[0], group[-1]
    change = Decimal(right["actual"]) - Decimal(left["actual"])
    print(size, left["store"], right["store"], change)

# Среди пяти магазинов «Река» опережает «Маяк» на 52 999,50 ₽. А среди залов площадью 240 м² та же «Река» уступает «Парку» 5 000 ₽. Ни одно сравнение не показывает, как изменятся продажи в самом «Маяке» с выходом ещё одного продавца. Для решения пригодятся число посетителей по часам и результаты похожих смен с разным числом сотрудников.
