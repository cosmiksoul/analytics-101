import csv

with open("variants.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def distance(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        curr = [i]
        for j, y in enumerate(b, 1):
            curr.append(min(prev[j] + 1, curr[j-1] + 1,
                            prev[j-1] + (x != y)))
        prev = curr
    return prev[-1]

edits = words = risky = 0
for r in rows:
    a = r["reference"].split()
    e = distance(a, r["hypothesis"].split())
    edits += e
    words += len(a)
    if r["intent"] != "оставить" or r["order"] != "804":
        risky += 1
        if e / len(a) < 0.20:
            print("Пропуск", r["id"])
print(edits, words, f"{edits/words:.1%}", risky)

# На 48 слов эталона приходится 8 правок. Общий WER равен 8 / 48, или примерно 16,7%. В B, C и E изменилось действие или номер заказа. При пороге 20% случаи B и C останутся без проверки. Для B можно спросить «Доставку № 804 на пятницу оставить или отменить?» По разметке спорный фрагмент занимает отрезок от 0,8 до 1,8 секунды.
