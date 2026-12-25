import csv
from collections import defaultdict

groups = defaultdict(list)
with open("instructions.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        groups[row["version"]].append(row)
for name, rows in groups.items():
    wrong = [r["order"] for r in rows if r["expected"] != r["actual"]]
    print(name, wrong, sum(int(r["form"]) for r in rows))
