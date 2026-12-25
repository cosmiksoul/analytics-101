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
print(split(4))
