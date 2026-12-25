import csv
from itertools import groupby

with open("door.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def card(lines):
    a, b = lines[0], lines[-1]
    return dict(doc=a["doc"], version=a["version"],
                pages=(a["page"], b["page"]),
                lines=(a["line"], b["line"]),
                text=" ".join(row["text"] for row in lines))

for section, group in groupby(rows, key=lambda row: row["section"]):
    print(card(list(group)))
