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

# Из 13 кандидатов осталось 10. У K11 разговор D2 из обучения, у K12 совпадает текст, K13 повторяет K3. После очистки список совпал с десятью оценёнными письмами. При поиске адаптер дал девять пригодных ответов, примеры восемь. Текущий тариф по-прежнему берём из справочника.
