import csv

def load(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

def key(row):
    return row["table"], row["col"]

headers = {key(r): r for r in load("headers.csv")}
cells = load("cells.csv")

for cell in cells:
    if int(cell["price"]) == 40:
        h = headers[key(cell)]
        print("Т-8 ред. 2", cell["table"], cell["page"], cell["row"],
              cell["col"], cell["zone"], h["group"], cell["price"],
              h["unit"], h["note"])
