import csv

with open("traces.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

expected = {"store": "Р8", "search": "Р8", "context": "Р8",
            "draft": "собран", "check": "принят"}

def first(row):
    for key, value in expected.items():
        if row[key] != value:
            return key
    return "ok"
for row in rows:
    print(row["id"], first(row))
