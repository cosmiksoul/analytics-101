import csv

def load(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

train = load("train.csv")
threads = {r["thread"] for r in train}
seen = {r["text"] for r in train}
ids = []
for r in load("candidates.csv"):
    if r["thread"] in threads or r["text"] in seen:
        print("Исключён", r["id"])
        continue
    ids.append(r["id"])
    seen.add(r["text"])
marks = load("marks.csv")
assert sorted(ids) == sorted(r["id"] for r in marks)
print("Осталось", len(ids))
for style in ("adapter", "examples"):
    print(style, sum(int(r[style]) * int(r["lookup"]) for r in marks))

# Из 13 писем осталось 10. K11 относится к разговору D2 из обучения, текст K12 уже встречался при обучении, а K13 повторяет K3. После очистки номера совпали с десятью записями в marks.csv. При поиске по свежим данным адаптер дал девять пригодных ответов, а примеры в запросе — восемь. Обоим вариантам нужен справочник с текущим тарифом.
