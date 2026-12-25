import json

with open("access.json", encoding="utf-8") as file:
    rows = json.load(file)

def prepare(user, order):
    row = rows.get(order)
    if row is None:
        return None
    if user in ("А", "Б") and user == row["owner"]:
        keys = ("status", "point")
    elif (user == "Сад" and row["point"] == "Сад"
          and row["status"] == "Готов"):
        keys = ("status", "shelf")
    else:
        return None
    return {key: row[key] for key in keys}

for user in ("А", "Б", "Сад"):
    print(user, prepare(user, "501"))
