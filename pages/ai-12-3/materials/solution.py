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

# При 850 МБ подходит восемь бит. Веса занимают 400 МБ, весь процесс 830 МБ, запас 20 МБ. На редких письмах девять успехов. При 700 МБ помещается только вариант на четыре бита с расходом 640 МБ. У него шесть успехов на редких письмах, значит, ни один вариант не проходит.
