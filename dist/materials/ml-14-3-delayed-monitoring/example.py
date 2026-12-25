import csv
from statistics import mean

def read(name):
    with open(name, encoding="utf-8") as f:
        return list(csv.DictReader(f))

shown, facts = read("shown.csv"), read("facts.csv")
for rows in (shown, facts):
    assert len({r["id"] for r in rows}) == len(rows)

for t in (30, 60, 80):
    seen = {r["id"]: int(r["actual"]) for r in facts
            if int(r["received"]) <= t}
    errors = [abs(int(r["minutes"]) - seen[r["id"]])
              for r in shown if r["id"] in seen]
    print(t, len(errors), len(shown),
          round(mean(errors), 2) if errors else None)
