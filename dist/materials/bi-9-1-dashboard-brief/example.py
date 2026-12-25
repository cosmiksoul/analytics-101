import csv

with open("minutes.csv", encoding="utf-8") as file:
    letter, screen = list(csv.DictReader(file))

def cost(method, days):
    return int(method["once"]) + days * int(method["daily"])

for d in [20, 30, 60]:
    print(d, "Письма", cost(letter, d), "Экран", cost(screen, d))
for d in range(1, 366):
    if cost(screen, d) < cost(letter, d):
        print("Первая смена с экономией", d)
        break
else:
    print("За год экономии нет")
