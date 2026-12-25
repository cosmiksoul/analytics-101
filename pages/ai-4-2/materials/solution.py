import csv

with open("traces.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

expected = {"store": "Р8", "search": "Р8", "context": "Р8",
            "draft": "собран", "check": "принят"}

def first(row):
    for key, value in expected.items():
        if row[key] != value:
            return key
    return "ok"
tests = {"search": "Найти Р8 среди результатов",
         "draft": "Сопоставить тип события с Р8",
         "check": "Проверить завершение на верном тексте"}
for row in rows[1:4]:
    key = first(row)
    print(row["id"], key, tests[key])


# У Т8 поиск пропустил доступную Р8. Проверяем наличие её кода среди найденных. У Т9 черновик заменил сборку выдачей. Сравниваем вид события. У Т10 программа проверки прервалась на корректном входе. Повторяем вызов на известном черновике и ждём штатного результата.
