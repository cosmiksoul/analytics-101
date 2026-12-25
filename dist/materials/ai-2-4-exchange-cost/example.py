import csv

with open("calls.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
total, ms = 0, 0
for r in rows:
    bill = 2 * int(r["input"]) + 8 * int(r["output"])
    total += bill
    ms += sum(int(r[k]) for k in ("before", "first", "rest", "check"))
    print(r["attempt"], r["status"], bill / 1000)
print(ms, "мс", total / 1000)
