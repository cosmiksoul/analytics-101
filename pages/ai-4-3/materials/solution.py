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
for t in (6, 9, 10):
    held, quality, _ = check(t)
    print(t, held, quality, "в пределах" if held <= 6 else "перегрузка")


# Порог 9 оставляет восемь обращений, порог 10 оставляет девять. Оба дают 100% среди отправленных, но не укладываются в возможности смены. Порог 6 оставляет пять вопросов и пропускает одну ошибку. Для решения о запуске нужно оценить её последствия.
