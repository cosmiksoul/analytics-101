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

# Берём показ и проверочный расчёт. Они занимают 14 + 12 = 26 токенов. С инструкцией и вопросом получается 44, с резервом 12 занято 56 из 64. Свободно 8. На продолжение можно оставить максимум 20. При резерве 21 не хватает одного места.
