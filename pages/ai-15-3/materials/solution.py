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

# Затронуты R7 и R8. Обе подмены впервые видны на этапе assemble даже с одинаковыми минутами. Автоматическую отправку по этому пути закрыли. Перед открытием проверим оба порядка возврата и отсутствие чужой строки до генерации. Масштаб за пределами выписки пока неизвестен.
