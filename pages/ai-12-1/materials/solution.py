import csv

with open("cases.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def score(method, group):
    sample = [r for r in rows if r["group"] == group]
    ready = sum(int(r[method]) for r in sample)
    full = sum(int(r[method]) * int(r["found"]) for r in sample)
    return ready, full

for threshold in (5, 7):
    options = [(price, name) for price, name in
               [(1, "template"), (3, "small"), (6, "large")]
               if score(name, "short")[1] >= 8
               and score(name, "long")[1] >= threshold]
    print(threshold, min(options))

# При первом пороге подходит малая модель за 3 единицы. Она верно отвечает на девять коротких вопросов и пять сложных. Шаблон справляется лишь с тремя сложными. Когда требуются семь верных ответов на сложные вопросы, остаётся большая модель за 6 единиц. У неё восемь верных ответов на короткие вопросы и семь на сложные.
