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

# При лимите 45 секунд в первой версии не справился никто. Во второй уложились А и Б. Участник В ответил верно, но потратил 55 секунд. Попросите коллегу выбрать магазин для разбора, назвать его заказы и вернуться к обзору, чтобы проверить Юг. Ожидаемые ответы — Север с 84%, покупки на 40 и 44 тысячи рублей, Юг со 100%. Запишите слова участника, время, первую заминку, правильность ответа и то, понадобилась ли подсказка.
