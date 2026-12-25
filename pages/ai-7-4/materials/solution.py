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

# Очередь составят 1, 3, 4 и 2. Останутся 5 и 6. У обеих выбран B. В пятой паре это ошибка. Цена 200 рублей указана без подъёма, а в ответе он включён. Такой вердикт нельзя оставлять единственным основанием для отправки обещания цены.
