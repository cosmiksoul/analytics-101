import csv
from statistics import mean

with open("history.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
for row in rows:
    for key in ["done", "seen", "minutes"]:
        row[key] = int(row[key])

def history(data, t):
    values = [r["minutes"] for r in data if r["who"] == "Lena"
              and 480 <= r["done"] < t and r["seen"] < t]
    return len(values), mean(values) if values else None

for t in [530, 600, 603, 604, 632, 725]:
    print(f"{t//60:02}:{t%60:02}", history(rows, t))
