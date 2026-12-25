import csv

with open("groups.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

def report(rows):
    checked = ok = expected = total = 0
    for r in rows:
        n, passed, size = (int(r[k]) for k in ("checked", "ok", "month"))
        if not n:
            raise ValueError(r["group"])
        checked += n
        ok += passed
        expected += size * passed / n
        total += size
    print(round(ok * 100 / checked, 2), round(expected * 100 / total, 2))
for r, n in zip(rows, [700, 200, 100]):
    r["month"] = n
report(rows)


# Из тысячи ответов ожидаем 686 верных по доставкам, 150 по отменам и 50 по сбоям. Всего 886, или 88,6%. Если отбирать только жалобы, даже внутри каждой группы трудные случаи могут встречаться чаще обычного. По такому набору удобно искать повторяющиеся ошибки, но судить обо всём месяце рискованно.
