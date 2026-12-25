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

seen, refusals = [], []
allowed = {("А", "501"), ("А", "503"), ("Б", "502"), ("Сад", "501")}
for user in ("А", "Б", "Сад", "Гость"):
    for order in ("501", "502", "503", "599"):
        data = prepare(user, order)
        if data is None:
            refusals.append("Проверьте заказ в своём кабинете")
            continue
        keys = {"status", "shelf" if user == "Сад" else "point"}
        assert set(data) == keys
        assert data == {k: rows[order][k] for k in keys}
        seen.append((user, order))
assert set(seen) == allowed and len(seen) == 4
assert len(refusals) == 12 and len(set(refusals)) == 1
print(seen, len(refusals))

# Из 16 сочетаний роли и номера разрешены четыре. Анна видит заказы 501 и 503, Борис — 502, сотрудник «Сада» — 501. В остальных 12 случаях на экране одна и та же фраза, а в список ничего не добавляется. В четырёх разрешённых запросах нет ни имени владельца, ни служебного примечания.
