import csv

with open("plans.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        gap = int(row["actual"]) - 80
        status = "ниже" if gap < 0 else "выше" if gap > 0 else "точно"
        label = f"{gap:+d}" if gap else "0"
        print(row["store"], "план 80 тыс. ₽,", status, label, "тыс. ₽")

# У «Маяка» и «Липы» при плане 80 тыс. ₽ точное выполнение, отклонение 0. У «Реки» при плане 80 тыс. ₽ превышение на 8 тыс. ₽. Никого приглашать не нужно. Слова и подписанные отклонения читаются на серой копии.
