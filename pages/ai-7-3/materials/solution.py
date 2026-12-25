import csv

with open("parcels.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def select(field, reply):
    return [r["parcel"] for r in rows if r[field] == reply]

rows[0]["item"] = "книги"
print("Книги", select("item", "книги"))
for num in ("1", "2"):
    matches = select("parcel", num)
    print(matches, [r["status"] for r in rows if r["parcel"] in matches])

# «Вы про посылку 1 или 2?» После уточнения «книги» остаются две записи. Номер позволяет выбрать одну. Для посылки 1 сотрудник может попросить курьера подождать до 17:45. Для посылки 2 нужно сообщить, что курьер уже уехал, и узнать, сможет ли он вернуться. Пока курьер не ответил, обещать, что он подождёт или вернётся, рано.
