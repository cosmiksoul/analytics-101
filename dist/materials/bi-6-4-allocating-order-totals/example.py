import csv
with open("basket.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["order"] == "701"]
coupon = 10001
weight = {r["category"]: int(r["amount"]) for r in rows}
priority = {r["category"]: int(r["priority"]) for r in rows}
base = sum(weight.values())
if base <= 0:
    raise ValueError("Нет основания для распределения")
parts, rest = {}, {}
for name, w in weight.items():
    parts[name], rest[name] = divmod(coupon * w, base)
left = coupon - sum(parts.values())
rank = sorted(weight, key=lambda n: (-rest[n], priority[n]))
for name in rank[:left]:
    parts[name] += 1
assert sum(parts.values()) == coupon
for name, kopecks in parts.items():
    print(name, "скидка в копейках", kopecks)
print("Всего копеек", sum(parts.values()))
