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

best = min(thresholds, key=lambda t: (evaluate("A", t, 6, 3, 2)[0], -t))
print("Порог", best)
print("A", evaluate("A", best, 6, 3, 2))
print("B", evaluate("B", best, 6, 3, 2))
