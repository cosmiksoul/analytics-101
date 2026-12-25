import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
point, day = "Юг", "16"
month = [r for r in rows if r["store"] == point]
expected = [r for r in month if r["day"] == day]
opened = [r for r in rows if r["store"] == point and r["day"] == day]

def total(group):
    return sum(int(r["amount"]) for r in group)

def numbers(group):
    return sorted(r["order"] for r in group)

print("Апрель", total(month))
for d in ["16", "17"]:
    print(d, total([r for r in month if r["day"] == d]))
print("Ждём", numbers(expected), total(expected))
print("Открыто", numbers(opened), total(opened))
print("Номера совпали", numbers(opened) == numbers(expected))
other = [r for r in month if r["day"] != day]
print("Подмена", numbers(other), total(other))

# Для Юга 16 апреля попадёт только № 86 на 1 000 ₽. После возврата выделен первый день, за 17 апреля тоже на 1 000 ₽. При ошибке вместо № 86 появятся № 87 и 88, по 500 ₽ каждый. Сумма не выдаст подмену.
