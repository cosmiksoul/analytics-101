import csv
from collections import defaultdict

groups = defaultdict(list)
with open("orders.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        groups[r["order"]].append((int(r["id"]), int(r["day"])))

def split(cut):
    result = {"рабочая": [], "контроль": [], "отдельно": []}
    for visits in groups.values():
        ids, days = zip(*visits)
        part = ("рабочая" if max(days) < cut else
                "контроль" if min(days) >= cut else "отдельно")
        result[part].extend(ids)
    return {k: sorted(v) for k, v in result.items()}
result = split(5)
print("Версия 2", result)
keys = {i: k for k, v in groups.items() for i, d in v}
def known(train, control):
    seen = {keys[i] for i in train}
    return sum(keys[i] in seen for i in control), len(control)
print(known([1, 3, 4, 6, 7, 9], [2, 5, 8, 10, 11]))
print(known(result["рабочая"], result["контроль"]))


# Рабочие строки 1–6, контрольная 11, отдельно 7–10. Заказы В и Г пересекли границу. По сравнению со случайным делением доля знакомых упала с 4 / 5 до 0 / 1. Одной строки слишком мало для надёжной оценки.
