import csv

with open("parts.csv", encoding="utf-8") as file:
    parts = {r["name"]: int(r["tokens"])
             for r in csv.DictReader(file)}

need = {"shown", "actual"}
picked = {name: n for name, n in parts.items() if name in need}
reserve = 12
used = 10 + 8 + sum(picked.values()) + reserve
print("Занято", used)
print("Все записи есть", need <= picked.keys())
print("В пределах окна", used <= 64)
