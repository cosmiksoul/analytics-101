import csv

with open("attempts.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def search(steps, limit_ms, budget, stop_repeat):
    seen = set()
    time = cost = 0
    for i, row in enumerate(rows, 1):
        ms, price = int(row["ms"]), int(row["cost"])
        if i > steps or time + ms > limit_ms or cost + price > budget:
            return i - 1, time, cost, "предел"
        time += ms
        cost += price
        if stop_repeat and row["fact"] in seen:
            return i, time, cost, "повтор"
        seen.add(row["fact"])
    return len(rows), time, cost, "конец списка"

for n in (1, 5):
    path = rows[:n]
    print(path[-1]["fact"], sum(int(r["ms"]) for r in path),
          sum(int(r["cost"]) for r in path))
print(search(5, 650, 10, False))

# Короткий путь занял 120 мс и две единицы, длинный — 720 мс и двенадцать. Вторая попытка ответа превысила пределы на 70 мс и две единицы. Проверка до запуска пропустила бы четыре шага за 600 мс и десять единиц. Для одного статуса достаточно первого.
