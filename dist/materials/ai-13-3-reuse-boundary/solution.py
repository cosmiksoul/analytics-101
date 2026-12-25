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

a, b = data["queries"][:2]
for q in [a, b, dict(a, allowed=False)]:
    print(check(dict(q, age=9), data["copy"]))

# В первом опыте Р1 ещё подходит. Во втором нужно читать другую памятку. В третьем чтение запрещено. Совпадение фразы не подтверждает ни редакцию, ни полномочия.
