from csv import DictReader
from statistics import mean

with open("evenings.csv", encoding="utf-8") as f:
    rows = list(DictReader(f))

def mae(y, pred):
    return mean(abs(a-b) for a, b in zip(y[3:], pred[3:]))

for column in ["spike", "step"]:
    y = [int(r[column]) for r in rows]
    print(column, "week", mae(y, [int(r["week"]) for r in rows]))
    for alpha in [0.2, 0.5, 0.8]:
        level, pred = 10, []
        for fact in y:
            pred.append(level)
            level += alpha*(fact-level)
        print(alpha, round(mae(y, pred), 4))
