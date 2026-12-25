import csv

with open("visits.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
limit = 45
for version in ["1", "2"]:
    group = [r for r in rows if r["version"] == version]
    right = [r for r in group if r["correct"] == "1"]
    alone = [r for r in right if r["helped"] == "0"]
    passed = [r for r in alone if int(r["seconds"]) <= limit]
    print("Версия", version, "Верно", len(right), "Самостоятельно", len(alone))
    print("В срок самостоятельно", len(passed), "из", len(group))
    print("Зачтены", [r["reader"] for r in passed])

# Сначала никто, после правки А и Б. В ответил верно за 55 секунд, что дольше нового лимита. Примеры заданий — «С какого магазина начнёте встречу и почему?», «Какие покупки составили его продажи?», «Вернитесь к общей картине и назовите результат Юга». Ожидаем Север с 84%, затем 40 и 44 тысячи, затем Юг со 100%. Для каждого задания запишите ответ дословно, верность, секунды, первую заминку и факт помощи.
