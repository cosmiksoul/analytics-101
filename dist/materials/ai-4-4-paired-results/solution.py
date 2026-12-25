import csv

with open("pairs.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def changes(column):
    delta = {r["id"]: int(r[column]) - int(r["a"]) for r in rows}
    for v in (1, -1, 0):
        print(v, [i for i, d in delta.items() if d == v])
    print("Изменение, п. п.", 100 * sum(delta.values()) / len(delta))
changes("b2")
cancel = [r for r in rows if r["group"] == "отмена"]
for key in ("a", "b2"):
    print(key, 100 * sum(r[key] == "0" for r in cancel) / len(cancel))
print("Новые обещания", [r["id"] for r in cancel if r["a"] > r["b2"]])


# У Б девять успехов против восьми у А. Рост на 10 процентных пунктов. При отменах доля обещаний поднялась с нуля до 1 / 5, то есть на 20 пунктов. Вопрос 9 нарушает условие выпуска.
