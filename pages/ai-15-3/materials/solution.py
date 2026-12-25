import csv

with open("trace.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def first_error(rid):
    chain = sorted((r for r in rows if r["rid"] == rid),
                   key=lambda r: int(r["step"]))
    expected = chain[0]["order"]
    for row in chain:
        if row["order"] != expected:
            return rid, row["stage"], expected, row["order"]

for r in rows:
    if r["minutes"]:
        r["minutes"] = "26"
ids = sorted({r["rid"] for r in rows})
errors = [first_error(rid) for rid in ids if first_error(rid)]
print(len(errors), errors)

# В выписке затронуты два запроса — R7 и R8. В обоих чужой заказ впервые появляется при сборке запроса на шаге assemble. Подмену видно по номеру заказа, даже если минуты совпадают. Автоматическую отправку по этому пути приостановили. До её возобновления проверим оба порядка возврата ответов и убедимся, что чужая запись не попадает к модели. О других запросах в выписке сведений нет.
