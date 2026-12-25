import csv

with open("ranking.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
with open("lengths.csv", encoding="utf-8") as file:
    cost = {r["id"]: int(r["tokens"]) for r in csv.DictReader(file)}

for k in range(1, 6):
    hits = complete = total = 0
    lengths = []
    for row in rows:
        top = row["rank"][:k]
        need = set(row["need"])
        total += len(need)
        hits += len(need & set(top))
        complete += need <= set(top)
        lengths.append(sum(cost[key] for key in top))
    if max(lengths) <= 160:
        print(k, complete, lengths)
        for row in rows:
            missing = set(row["need"]) - set(row["rank"][:k])
            if missing:
                print(row["q"], sorted(missing))

# Четыре места дают три полных набора. Расходы составляют 145, 150, 150 и 160 токенов. Для вопроса 4 нужна ещё F. В прежнем порядке она доводит объём до 185 токенов. Чтобы сохранить лимит, стоит проверить другой порядок.
