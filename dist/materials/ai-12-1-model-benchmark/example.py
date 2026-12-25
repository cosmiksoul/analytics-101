import csv

with open("cases.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def score(method, group):
    sample = [r for r in rows if r["group"] == group]
    ready = sum(int(r[method]) for r in sample)
    full = sum(int(r[method]) * int(r["found"]) for r in sample)
    return ready, full

for name in ("template", "small", "large"):
    print(name, score(name, "short"), score(name, "long"))
