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


# При пороге 9 оператор получит восемь вопросов, при пороге 10 — девять. Все отправленные ответы верны, но за смену оператор не успеет помочь остальным покупателям. При пороге 6 оператор получит пять вопросов, зато один из отправленных ответов неверен. Прежде чем выбирать этот порог, оцените последствия ошибки.
