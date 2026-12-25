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

# По пяти магазинам от «Маяка» до «Реки» разница +52 999,50 ₽. В залах 240 м² от «Парка» до «Реки» она равна −5 000 ₽. Связь между группами сохранилась. Для решения нужны, например, данные о посетителях по часам и о результатах сопоставимых смен с разной численностью в малых залах.
