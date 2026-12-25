import csv
import json
import re

with open("order-schema.json", encoding="utf-8") as file:
    schema = json.load(file)
with open("parcels.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def read(args):
    if not isinstance(args, dict) or set(args) != set(schema["required"]):
        return "Проверьте поля", []
    value = args["order_id"]
    pattern = schema["properties"]["order_id"]["pattern"]
    if not isinstance(value, str) or not re.fullmatch(pattern, value):
        return "Нужен номер с чека", []
    found = [r for r in rows if r["order_id"] == value]
    if len({r["parcel_id"] for r in found}) < len(found):
        return "Сверить дубли", []
    return ("found" if found else "empty"), found

for number in ("P-7091", "Z-0042"):
    kind, items = read({"order_id": number})
    print(kind, [r["status"] for r in items])
