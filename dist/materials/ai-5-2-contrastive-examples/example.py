import csv

with open("refund.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

rules = {
    "один образец": lambda r: True,
    "товар": lambda r: r["item"] == "лампа",
    "запись": lambda r: r["record"] == "1"
}
for name, decide in rules.items():
    wrong = [r["id"] for r in rows if decide(r) != (r["expected"] == "1")]
    print(name, wrong)
