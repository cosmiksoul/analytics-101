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

times = [530, 600, 603, 604, 632, 725]
later = dict(who="Lena", done=2040, seen=2041, minutes=90)
assert all(history(rows, t) == history(rows + [later], t) for t in times)
assert history(rows, 600) == (1, 20)
rows[2]["seen"] = 599
assert history(rows, 600) == (2, 30)
print("Все проверки пройдены", history(rows, 600))
