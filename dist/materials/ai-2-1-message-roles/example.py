import csv
from itertools import zip_longest

with open("messages.csv", encoding="utf-8") as f:
    data = {r["key"]: r for r in csv.DictReader(f)}

def compare(left, right):
    for i, (a, b) in enumerate(zip_longest(left, right), 1):
        if a != b:
            return i, a, b
    return "Совпало"
full = ["И", "А", "Б", "Г4", "В"]
short = ["И", "Б", "Г4", "В"]
print(compare([data[k] for k in full], [data[k] for k in short]))
