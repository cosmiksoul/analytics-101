import csv

with open("calls.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
for key, rate in [("input", 2), ("output", 16)]:
    print(key, sum(int(r[key]) for r in rows) * rate / 1000)
print(sum(2 * int(r["input"]) + 16 * int(r["output"]) for r in rows) / 1000)
print(max((int(r[k]), r["attempt"], k) for r in rows
          for k in ("before", "first", "rest", "check")))


# За обе попытки магазин заплатит 4,6 единицы за входные токены и 1,44 за выходные. Итого 6,04 единицы. Дольше всего пришлось ждать первого фрагмента во второй попытке — 700 мс.
