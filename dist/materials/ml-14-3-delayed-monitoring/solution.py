import csv
from statistics import mean

def read(name):
    with open(name, encoding="utf-8") as f:
        return list(csv.DictReader(f))

shown, facts = read("shown.csv"), read("facts.csv")
for rows in (shown, facts):
    assert len({r["id"] for r in rows}) == len(rows)

seen = {r["id"]: int(r["actual"]) for r in facts}
assert set(seen) == {r["id"] for r in shown}
for delay in (0, 6):
    errors = {"near": [], "far": []}
    for r in shown:
        y = seen[r["id"]] + (delay if r["zone"] == "far" else 0)
        errors[r["zone"]].append(abs(y-int(r["minutes"])))
    a, b = [mean(e) for e in errors.values()]
    print(delay, a, b, .75*a+.25*b, .25*a+.75*b)
