import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

seen = [r for r in rows if int(r["reviewed"]) <= 14]
good = sum(int(r["solved"]) for r in seen)
print(round(100 * good / len(seen), 2))
print(good, good + len(rows) - len(seen))
for sample in (seen, rows):
    print(sum(int(r["person"]) for r in sample))

# К 14:00 верными признали 6 из 7 проверенных ответов, примерно 85,71%. На всю смену приходится от 6 до 9 верных ответов из 10. Человек участвовал в трёх разговорах, но оценили пока только один из них. По нему рано судить об остальных двух.
