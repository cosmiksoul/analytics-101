import csv

with open("receipts.csv", encoding="utf-8") as file:
    expected = [r for r in csv.DictReader(file) if r["point"] == "Север"]
fields = ["order", "day", "point", "amount"]
with open("north.csv", encoding="utf-8") as file:
    reader = csv.DictReader(file)
    print("Столбцы совпали", reader.fieldnames == fields)
    actual = list(reader)

def values(data):
    return sorted(tuple(r[f] for f in fields) for r in data)

print("Строки совпали", values(actual) == values(expected))
print("Заказы", [r["order"] for r in actual])
print("Сумма", sum(int(r["amount"]) for r in actual))
