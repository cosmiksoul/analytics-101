import json

with open("note.json", encoding="utf-8") as file:
    notes = json.load(file)

def check(action, doc, line, text):
    if action != "quote" or doc != "62":
        return "Вне поручения"
    expected = notes[doc].get(line)
    if expected is None or expected != text:
        return "Нужна сверка"
    return f"Строка {line} — {text}"

phrase = notes["62"]["2"]
for action in ("quote", "move"):
    print(check(action, "62", "2", phrase))
