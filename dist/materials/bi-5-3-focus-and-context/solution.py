import csv
limit = 11
with open("wait.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        for hour in ("09", "12", "15", "18"):
            value = int(row[hour])
            if value > limit:
                print(row["store"], hour, value, value - limit)

# За 22 апреля среднее время ожидания превысило 11 минут в трёх магазинах. Самая большая задержка была в М07 с 14:00 до 15:00. В таблице у М03 к 15:00 будет 12 минут (+1), у М07 к 15:00 — 18 минут (+7), у М11 к 18:00 — 12 минут (+1). Покажите таблицу сразу или дайте под описанием ссылку, доступную с клавиатуры.
