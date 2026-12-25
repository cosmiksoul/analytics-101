import csv

with open("judge.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def winner(row, order):
    return order[0] if row[order] == "L" else order[1]

with open("pairs.csv", encoding="utf-8") as file:
    flags = [r["pair"] for r in csv.DictReader(file) if r["flag"] == "1"]
queue = [r["pair"] for r in rows if winner(r, "AB") != winner(r, "BA")]
queue = list(dict.fromkeys(queue + flags))[:4]
print("Очередь", queue)
for r in rows:
    if r["pair"] not in queue:
        print(r["pair"], winner(r, "AB"), r["gold"])

# Сначала к редактору попадут пары 1, 3 и 4, затем пара 2. В парах 5 и 6 при порядке AB модель выбрала B. В пятой паре это ошибка. В источнике цена 200 рублей указана без подъёма, а в ответе подъём включён в цену. Прежде чем сообщать стоимость, оператору придётся сверить и эту пару.
