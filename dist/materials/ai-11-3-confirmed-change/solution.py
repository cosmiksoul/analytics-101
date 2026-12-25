import json

with open("consent.json", encoding="utf-8") as file:
    consent = json.load(file)

receipts = {}
card = {"slot": "14:00–16:00", "version": 3}
writes = []

def apply(key, change):
    if key != consent["key"] or change != consent["change"]:
        return "Требуется согласование"
    if key in receipts:
        return receipts[key]
    if card["version"] != change["version"]:
        return "Карточка изменилась"
    card["slot"] = change["slot"]
    card["version"] += 1
    writes.append((key, card["slot"], card["version"]))
    receipts[key] = writes[-1]
    return receipts[key]

original = consent["change"]
apply("R8", original)
print("Результат уточняется")
print(apply("R8", {**original, "slot": "20:00–22:00"}))
print(apply("R8", original))
print(writes)
assert writes == [receipts["R8"]] == [("R8", "18:00–20:00", 4)]

# Пока идёт сверка, можно написать «Проверяю, сохранился ли перенос». Покупатель не подтверждал интервал 20:00–22:00, поэтому программа отклоняет изменение. При точном повторе она возвращает прежнюю квитанцию. В ней версия 4 и интервал 18:00–20:00. В журнале одна запись R8, в словаре одна квитанция. Перенос состоялся, хотя первый ответ потерялся.
