import csv

with open("trace.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def first_error(rid):
    chain = sorted((r for r in rows if r["rid"] == rid),
                   key=lambda r: int(r["step"]))
    expected = chain[0]["order"]
    for row in chain:
        if row["order"] != expected:
            return rid, row["stage"], expected, row["order"]

print(first_error("R7"))
