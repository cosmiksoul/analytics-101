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


# Строки 1–6 остались в рабочей части, строка 11 попала в контрольную. Переписка по заказам В и Г пересекла границу, поэтому строки 7–10 отложили. При случайном разбиении четыре вопроса из пяти относились к знакомым заказам. Теперь единственный контрольный вопрос касается нового заказа. По одному вопросу судить о качестве рано.
