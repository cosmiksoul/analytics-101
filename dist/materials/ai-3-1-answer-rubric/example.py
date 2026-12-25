import csv

with open("facts.csv", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        marks = [int(row[k]) for k in ("address", "hours")]
        good = marks.count(1)
        errors = marks.count(-1)
        accept = errors == 0 and good == len(marks)
        print(row["id"], good * 100 // len(marks), errors, accept)
