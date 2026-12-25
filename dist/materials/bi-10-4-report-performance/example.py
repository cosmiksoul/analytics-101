import csv

with open("timings.csv", encoding="utf-8") as file:
    records = list(csv.DictReader(file))
parts = ["read", "compute", "transfer", "draw"]
for row in records:
    if row["charts"] == "6":
        seconds = sum(int(row[p]) for p in parts)
        print(row["source"], row["visit"], seconds, "с")
