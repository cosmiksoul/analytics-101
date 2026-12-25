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


# В Т8 поиск пропустил доступную выписку Р8. Ищем её код среди результатов поиска. В Т9 черновик сообщает о выдаче, хотя заказ только собрали. Сверяем вид события с выпиской. В Т10 программа проверки прервалась на верных данных. Запускаем её с тем же черновиком и проверяем, вернёт ли она ожидаемый результат.
