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

for stop in (True, False):
    print(search(4, 500, 8, stop))
