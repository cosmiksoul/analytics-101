import json

keep = ("trace", "ms", "version", "step", "length")
clean = []
with open("events.jsonl", encoding="utf-8") as file:
    for line in file:
        row = json.loads(line)
        clean.append({k: row[k] for k in keep})

def history(tag):
    events = [r for r in clean if r["trace"] == tag]
    return sorted(events, key=lambda r: r["ms"])

assert all(not {"mail", "buyer"}.intersection(r) for r in clean)
for row in history("T5"):
    print(row["ms"], row["version"], row["step"], row["length"])
for age in (6, 7, 30):
    print(age, [k for k, days in (("события", 7), ("суммы", 30))
                if age < days])

# Обращение T5 обработала версия v1. Работа началась на отметке 5 мс. Программа извлекла четыре цифры и сохранила все четыре при преобразовании. Чтение отмечено на 20-й миллисекунде. С начала обработки прошло 20 − 5 = 15 мс. В очищенном журнале нет полей mail и buyer. Через 6 суток доступны и события, и суммы. Через 7 суток остаются только суммы, через 30 удаляются и они.
