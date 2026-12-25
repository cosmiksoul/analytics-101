import csv
limit = 12
with open("wait.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        for hour in ("09", "12", "15", "18"):
            value = int(row[hour])
            if value > limit:
                print(row["store"], hour, value, value - limit)
