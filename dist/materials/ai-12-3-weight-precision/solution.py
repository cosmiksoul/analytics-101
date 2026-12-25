import csv

with open("weights.csv", encoding="utf-8") as file:
    weights = [int(r["hundredths"]) for r in csv.DictReader(file)]
with open("memory.csv", encoding="utf-8") as file:
    runs = list(csv.DictReader(file))

def quantize(x, step):
    return min(range(-100, 101, step), key=lambda y: abs(y - x))

def total(row, cache):
    packed = 400 * int(row["bits"]) // 8
    return packed + int(row["metadata"]) + 140 + cache

for limit in (850, 700):
    good = [(r["bits"], total(r, 270), limit - total(r, 270))
            for r in runs if total(r, 270) <= limit
            and int(r["common"]) >= 95 and int(r["rare"]) >= 9]
    print(limit, good or "Нет подходящего варианта")

# При лимите 850 МБ проходит вариант с восемью битами на вес. Сами веса занимают 400 МБ, весь процесс — 830 МБ. В запасе 20 МБ. На редких вопросах модель дала 9 верных ответов из 10. При лимите 700 МБ помещается только четырёхбитный вариант. Он занимает 640 МБ, но справляется лишь с шестью редкими вопросами. Подходящего варианта нет.
