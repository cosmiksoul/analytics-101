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

# Для сверки в 12:06 доступен только показанный срок в 29 минут. Поездка к этому моменту завершилась, но отметка пришла в 12:07. Тогда видна и длительность в 36 минут. Разница составляет 7 минут.
