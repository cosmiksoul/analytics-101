import csv

def find(order, kind, now):
    with open("events.csv", encoding="utf-8") as file:
        rows = [r for r in csv.DictReader(file)
                if r["order"] == order
                and r["kind"] == kind
                and r["known"] <= now]
    if not rows:
        return "нет подтверждения"
    if len(rows) > 1:
        return "проверить записи"
    return int(rows[0]["minutes"])

for now in ("12:06", "12:07"):
    shown = find("1314", "shown", now)
    actual = find("1314", "actual", now)
    print(now, shown, actual)
    if isinstance(shown, int) and isinstance(actual, int):
        print("Разница в минутах", actual - shown)

# В 12:06 оператор видит только срок, который показали покупателю, — 29 минут. Курьер уже вручил заказ, но запись об этом поступит в 12:07. Из неё оператор узнает, что поездка заняла 36 минут. Теперь можно назвать разницу в 7 минут.
