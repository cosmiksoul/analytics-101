import csv

with open("threshold.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def fraction(x, n):
    return round(100 * x / n, 1) if n else "—"

def check(t):
    sent = [r for r in rows if int(r["score"]) >= t]
    held = [r for r in rows if int(r["score"]) < t]
    good = sum(r["correct"] == "1" for r in sent)
    justified = sum(r["data"] == "0" for r in held)
    return (len(held), fraction(good, len(sent)),
            fraction(justified, len(held)))
print("Порог, отказов, верных ответов %, верных отказов %")
for t in (1, 6, 9, 11):
    print(t, *check(t))
