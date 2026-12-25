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

# На 48 слов эталона приходится 8 правок, WER около 16,7%. В B, C и E нарушено действие или номер. Порог пропустит B и C. Для B подойдёт вопрос «Доставку № 804 на пятницу оставить или отменить?» Спорное место в разметке находится между 0,8 и 1,8 секунды. О звуке сведений нет.
