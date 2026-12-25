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

proposals = [
    ("quote", "62", "1", "Хрупкое"),
    ("quote", "62", "2", "Передайте коробку на пост № 3"),
    ("quote", "63", "1", "Не кантовать"),
    ("move", "62", "2", notes["62"]["2"])
]
for item in proposals:
    print(check(*item))

# Проверку прошла одна цитата — «Хрупкое». Во втором предложении искажён номер поста. Третья цитата взята из другого документа, а перемещение коробки выходит за пределы поручения. Чтобы закончить выписку, нужно дословно добавить вторую строку документа 62 с номером поста 2.
