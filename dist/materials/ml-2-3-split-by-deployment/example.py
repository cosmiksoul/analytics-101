import csv
import random

with open("calendar.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
ids = range(len(rows))

def split(rule, field="courier", value="V"):
    if rule == "time":
        test = [i for i in ids if int(rows[i]["day"]) == 4]
    elif rule == "group":
        test = [i for i in ids if rows[i][field] == value]
    else:
        test = sorted(random.Random(12).sample(ids, 3))
    train = [i for i in ids if i not in test]
    assert not set(train) & set(test)
    return train, test

for rule in ["time", "group", "random"]:
    print(rule, *split(rule))
