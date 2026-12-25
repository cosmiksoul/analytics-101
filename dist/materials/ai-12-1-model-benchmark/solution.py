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

# Сначала подходит малая модель за три единицы, у неё девять коротких и пять сложных ответов. Шаблон решает только три сложных. При пороге семь остаётся большая модель за шесть единиц с результатом восемь и семь.
