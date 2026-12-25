import csv

def load(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

rows = load("marks.csv")
for style in ("plain", "examples", "adapter"):
    for source in ("old", "lookup"):
        tone = sum(int(r[style]) for r in rows)
        price = sum(int(r[source]) for r in rows)
        both = sum(int(r[style]) * int(r[source]) for r in rows)
        print(style, source, tone, price, both)
