from encoder import evaluate
from csv import DictReader

with open("limits.csv", encoding="utf-8") as f:
    times = {r["name"]: int(r["p95"]) for r in DictReader(f)}
predictions, truth = evaluate(extra=True)
for name, pred in predictions.items():
    wrong = [i for i, (p, t) in enumerate(zip(pred, truth), 1) if p != t]
    print(name, wrong, times[name])
