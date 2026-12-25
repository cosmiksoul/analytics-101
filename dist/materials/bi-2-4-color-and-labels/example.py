import csv

with open("plans.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        gap = int(row["actual"]) - int(row["plan"])
        status = "ниже" if gap < 0 else "выше" if gap > 0 else "точно"
        label = f"{gap:+d}" if gap else "0"
        print(row["store"], status, label, "тыс. ₽")
