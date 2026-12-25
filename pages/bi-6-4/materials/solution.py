import csv
with open("basket.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["order"] == "701"]
coupon = 10000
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
for name, w in weight.items():
    print(name, "после скидки, коп.", w * 100 - parts[name])
print("К оплате, коп.", base * 100 - coupon)
with open("basket.csv", encoding="utf-8") as file:
    pairs = list(csv.DictReader(file))
sets = [{r["order"] for r in pairs if r["category"] == c} for c in weight]
print("Чеков с обеими категориями", len(set.intersection(*sets)))

# Получаем 6 666 и две трети копейки у книг, 3 333 и треть у посуды. Дополнительная копейка полагается книгам. Скидки составят 66,67 и 33,33 ₽. К оплате останется 733,33 и 366,67 ₽, всего 1 100 ₽. Обе категории есть в одном заказе № 701.
