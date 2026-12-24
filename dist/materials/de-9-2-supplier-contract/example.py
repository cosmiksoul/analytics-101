import json

reference = {1082: 2040, 1068: 4460}
base = json.loads('{"version":1,"order_id":1082,"currency":"RUB",'
                  '"unit":"ruble","amount":2040}')

def verify(row):
    if not set(base) <= row.keys():
        return "schema"
    version = row["version"]
    if type(version) is not int or version not in (1, 2):
        return "schema"
    unit, factor = ("ruble", 1) if version == 1 else ("kopeck", 100)
    if row["currency"] != "RUB" or row["unit"] != unit:
        return "schema"
    key, amount = row["order_id"], row["amount"]
    if type(key) is not int or key < 1 or type(amount) is not int or amount < 0:
        return "schema"
    if key not in reference or amount != reference[key] * factor:
        return "control"
    return f"v{version}"

renamed = base.copy()
renamed["total"] = renamed.pop("amount")
for case, row, result in [
    ("extra", base | {"terminal": "desk2"}, "v1"),
    ("renamed", renamed, "schema"),
    ("wrong unit", base | {"unit": "kopeck"}, "schema"),
    ("silent", base | {"amount": 204000}, "control"),
    ("new", base | {"version": 2, "unit": "kopeck", "amount": 204000}, "v2"),
]:
    print(case, verify(row))
    assert verify(row) == result
