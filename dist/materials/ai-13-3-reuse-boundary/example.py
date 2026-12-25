import json

with open("copies.json", encoding="utf-8") as file:
    data = json.load(file)

def check(q, copy):
    if not q["allowed"]:
        return "нет доступа"
    if q["role"] != copy["role"]:
        return "другая аудитория"
    if q["rev"] != copy["rev"]:
        return "новая редакция"
    if not 0 <= q["age"] < 10:
        return "проверить возраст"
    return "подходит"

for q in data["queries"]:
    print(check(q, data["copy"]))
