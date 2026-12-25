import csv

with open("dates.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def compare(column):
    fixed, lost = [], []
    for r in rows:
        old = r["i1"] == r["expected"]
        new = r[column] == r["expected"]
        if old and not new:
            lost.append(r["id"])
        if not old and new:
            fixed.append(r["id"])
    return fixed, lost
for version in ("i2", "i3"):
    print(version, *compare(version))
