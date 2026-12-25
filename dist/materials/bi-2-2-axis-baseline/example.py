import csv

with open("departments.csv", encoding="utf-8") as file:
    share = {r["department"]: 100 * int(r["paid"]) / int(r["orders"])
             for r in csv.DictReader(file)}

for start in (0, 90, 92):
    games = share["Игры"] - start
    books = share["Книги"] - start
    print(start, games, books, round(books / games, 4))
