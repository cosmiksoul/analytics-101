import csv

def trial(name):
    shown = late = 0
    with open("trial.csv", encoding="utf-8") as file:
        for row in csv.DictReader(file):
            if row["series"] != name:
                continue
            shown += int(row["added"])
            late += int(row["late"])
            print(shown, late)
            if int(row["critical"]):
                return "возврат"
            if 100 * late > 5 * shown:
                return "пауза"
    return "проверить другие условия"

print(trial("next"))

# По итогам 20, 50 и 100 показов накопленные доли равны 5%, 4% и 7%. В третьем окне нужна пауза. При выдуманном адресе возвращают прежний вариант немедленно, до подсчёта доли.
