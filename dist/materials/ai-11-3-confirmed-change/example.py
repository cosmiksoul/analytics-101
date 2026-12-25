import json

with open("consent.json", encoding="utf-8") as file:
    consent = json.load(file)

receipts = {}
card = {"slot": "14:00–16:00", "version": 3}
writes = []

def apply(key, change):
    if key != consent["key"] or change != consent["change"]:
        return "Требуется согласование"
    if key in receipts:
        return receipts[key]
    if card["version"] != change["version"]:
        return "Карточка изменилась"
    card["slot"] = change["slot"]
    card["version"] += 1
    writes.append((key, card["slot"], card["version"]))
    receipts[key] = writes[-1]
    return receipts[key]

for _ in range(2):
    print(apply("R8", consent["change"]))
print("Изменений", len(writes))
