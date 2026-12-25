import csv, json
from collections import defaultdict

plan, got = {}, defaultdict(set)
with open("shift.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        key = row["id"]
        pair = row["decision"], row["source"]
        if row["kind"] == "plan":
            if key in plan:
                raise ValueError("Повтор в плане " + key)
            plan[key] = pair
        else:
            got[key].add(pair)

def report(filename):
    if set(got) - set(plan):
        raise ValueError("Лишний ключ в результате")
    marks = {}
    for key, target in plan.items():
        values = got[key]
        if len(values) > 1:
            raise ValueError("Конфликт " + key)
        actual = next(iter(values), None)
        marks[key] = ("пропуск" if actual is None else "верно" if actual == target
                      else "решение" if actual[0] != target[0] else "источник")
    with open(filename, "w", encoding="utf-8") as out:
        json.dump({"versions": ["П2", "Р1", "М4", "И3", "код 1"], "marks": marks},
                  out, ensure_ascii=False, indent=2)
    print(marks, list(marks.values()).count("верно"), "из", len(plan))
got["К1"].add(("да", "С1"))
got["К3"].add(("да", "С3"))
report("report2.json")
with open("report2.json", encoding="utf-8") as f:
    data = json.load(f)
assert len(got["К1"]) == 1 and len(data["marks"]) == 5
print(data["versions"])


# Пройдут К1, К3, К4 и К5. Итого 4 из 5, или 80%. У К2 по-прежнему неверный код источника. Одинаковая пара К1 добавлена в множество второй раз и не изменила его размер.
