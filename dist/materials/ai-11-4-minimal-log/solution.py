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

# У T5 версия v1, после извлечения и обработки осталось четыре цифры. В 20 мс есть чтение. В очищенных событиях нет письма и покупателя. Через шесть суток остаются оба вида записей, через семь только суммы, через тридцать не остаётся ни одного.
