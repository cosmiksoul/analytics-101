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


# В столбце b2 девять верных ответов из десяти, у А — восемь. Общая доля успехов выросла с 80 до 90%, на 10 процентных пунктов. Но на пять отмен теперь приходится одно ложное обещание. Рост с 0 до 20% в этой группе составляет 20 процентных пунктов. Обещание в ответе на вопрос № 9 не позволяет выпустить версию.
