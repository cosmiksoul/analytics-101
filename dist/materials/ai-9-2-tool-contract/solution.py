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

for number in ("Z-0043", "Z-0044", "Z-0042"):
    kind, items = read({"order_id": number})
    print(number, kind, len(items))
rows.append(rows[0].copy())
print(read({"order_id": "Z-0042"})[0])

# У Z-0043 одна посылка, у Z-0044 список пуст. В заказе Z-0042 две разные коробки. После добавления копии один номер посылки встречается дважды, и функция требует сверки. Если же убирать повторы по номеру заказа, из списка исчезнет коробка с чашками, даже когда в таблице нет ошибок.
