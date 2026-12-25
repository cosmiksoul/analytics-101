import csv
from itertools import groupby

with open("door.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def card(lines):
    a, b = lines[0], lines[-1]
    return dict(doc=a["doc"], version=a["version"],
                pages=(a["page"], b["page"]),
                lines=(a["line"], b["line"]),
                text=" ".join(row["text"] for row in lines))

cards = [card(rows[i:i+6]) for i in range(0, len(rows), 5)]
for item in cards:
    print(item)
for x, y in [(1, 3), (4, 6), (4, 7), (8, 10)]:
    if not any(int(c["lines"][0]) <= x <= y <= int(c["lines"][1])
               for c in cards):
        print("Пропуск", x, y)

# Обе карточки относятся к третьей редакции Д-7. В первую вошли строки 1–6 со страниц 1–2, во вторую — строки 6–10 со страницы 2. Для трёх вопросов из четырёх достаточно одной карточки. Чтобы объяснить, с какого момента отсчитывают время, нужны обе. В первой не хватает строки 7, во второй — строк 4 и 5.
