import csv

with open("queue.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
thresholds = [0.90, 0.80, 0.70, 0.60, 0.50, 0.30]

def evaluate(batch, t, k, miss, extra):
    group = [r for r in rows if r["batch"] == batch]
    passed = [r for r in group if float(r["risk"]) >= t]
    passed.sort(key=lambda r: (-float(r["risk"]), int(r["id"])))
    calls = passed[:k]
    tp = sum(int(r["minutes"]) > 40 for r in calls)
    fn = sum(int(r["minutes"]) > 40 for r in group) - tp
    fp = len(calls) - tp
    return miss*fn + extra*fp, len(calls), fn, fp

for t in thresholds:
    cost, n, fn, fp = evaluate("A", t, 4, 5, 1)
    print(t, "расход", cost, "звонки", n, "пропуски", fn, "ложные", fp)
