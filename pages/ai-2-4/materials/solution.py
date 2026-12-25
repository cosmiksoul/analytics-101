import csv

with open("calls.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
for key, rate in [("input", 2), ("output", 16)]:
    print(key, sum(int(r[key]) for r in rows) * rate / 1000)
print(sum(2 * int(r["input"]) + 16 * int(r["output"]) for r in rows) / 1000)
print(max((int(r[k]), r["attempt"], k) for r in rows
          for k in ("before", "first", "rest", "check")))


# За вход начислят 4,6, за выход 1,44. Сумма за две попытки 6,04. Самый длинный этап занял 700 мс во второй попытке. Это ожидание первого фрагмента.
