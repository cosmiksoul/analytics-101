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

# «Вы про посылку 1 или 2?» По книгам подходят обе записи. Для первой сотрудник может попросить курьера задержаться до 17:45. Для второй нужно сначала сообщить об отъезде и уточнить возможность возвращения. Ничего из этого ещё не согласовано.
