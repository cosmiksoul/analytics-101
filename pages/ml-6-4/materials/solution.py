from csv import DictReader
from math import ceil, inf

with open("cal.csv", encoding="utf-8") as f:
    s = sorted(abs(int(r["actual"]) - int(r["pred"])) for r in DictReader(f))
q = (s + [inf])[ceil((len(s)+1)*90/100)-1]
with open("week.csv", encoding="utf-8") as f:
    rows = list(DictReader(f))
print(2*q)
for area in ("Центр", "Заречье", None):
    ok = [abs(int(r["actual"])-int(r["pred"])) <= q
          for r in rows if area is None or r["area"] == area]
    print(area, sum(ok), len(ok), sum(ok)/len(ok))
