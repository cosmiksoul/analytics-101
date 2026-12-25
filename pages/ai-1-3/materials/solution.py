import csv

with open("parts.csv", encoding="utf-8") as file:
    parts = {r["name"]: int(r["tokens"])
             for r in csv.DictReader(file)}

need = {"shown", "replay"}
picked = {name: n for name, n in parts.items() if name in need}
assert need <= picked.keys()
base = 10 + 8 + sum(picked.values())
limit = 64 - base
for reserve in (12, limit, limit + 1):
    used = base + reserve
    print(reserve, used, 64 - used, used <= 64)

# Нужны запись о показе и проверочный расчёт. Они занимают 14 + 12 = 26 токенов, а вместе с инструкцией и вопросом — 44. Если оставить на ответ 12 токенов, заняты 56 из 64 и свободны ещё 8. На ответ можно отвести не больше 64 − 44 = 20 токенов. Если добавить ещё один, потребуется уже 65.
