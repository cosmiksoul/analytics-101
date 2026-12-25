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

# На первой проверке опоздал один ответ из 20 (5%), на второй — два из 50 (4%), на третьей — семь из 100 (7%). Ровно 5% ещё допустимы. Пауза нужна после 100 показов. При выдуманном адресе прежнюю версию возвращают сразу, не дожидаясь очередного подсчёта.
