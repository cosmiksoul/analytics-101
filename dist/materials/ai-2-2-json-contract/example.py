import json

def check(line):
    try:
        row = json.loads(line)
    except json.JSONDecodeError:
        return "ошибка чтения"
    if type(row) is not dict or set(row) != {"decision", "minutes", "source"}:
        return "ключи"
    minutes, source = row["minutes"], row["source"]
    if row["decision"] == "уточнить":
        return "уточнить" if minutes is None and source is None else "конфликт"
    if row["decision"] != "ответить":
        return "решение"
    if type(minutes) is not int or minutes <= 0:
        return "минуты"
    return "ответить" if type(source) is str and source.strip() else "источник"

with open("cards.jsonl", encoding="utf-8") as file:
    for line in file:
        print(check(line))
