import csv

with open("parcels.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def select(field, reply):
    return [r["parcel"] for r in rows if r[field] == reply]

for field, reply in [("order", "902"), ("parcel", "2"), ("parcel", "3")]:
    print(reply, select(field, reply))
