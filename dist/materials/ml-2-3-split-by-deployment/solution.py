import csv
import random

with open("calendar.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
ids = range(len(rows))

train = [i for i in ids if int(rows[i]["day"]) < 4 and rows[i]["area"] != "E"]
test = [i for i in ids if int(rows[i]["day"]) == 4 and rows[i]["area"] == "E"]
def values(idx, key):
    return {rows[i][key] for i in idx}

assert max(int(d) for d in values(train, "day")) < 4
assert values(test, "day") == {"4"}
assert values(train, "area").isdisjoint(values(test, "area"))
print(train, test)
print(values(train, "courier") & values(test, "courier"))
