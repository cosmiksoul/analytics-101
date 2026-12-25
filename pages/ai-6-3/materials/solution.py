import csv

with open("storage.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def public_terms(shop, order, asof):
    if order > asof:
        raise ValueError("Проверьте даты")
    for r in rows:
        if r["shop"] != shop or r["audience"] != "public":
            continue
        if r["kind"] != "term" or r["published"] > asof:
            continue
        if r["start"] <= order and (not r["end"] or order < r["end"]):
            yield r["id"], r["days"]

for shop in ("Север", "Юг"):
    for day in ("2026-03-15", "2026-03-16"):
        result = list(public_terms(shop, day, "2026-03-17"))
        assert all(k != "D" for k, _ in result)
        print(shop, day, result)

# На «Севере» заказ от 15 марта подпадает под правило A со сроком три дня. Для заказа от 16 марта действует правило B — пять дней. На «Юге» в обоих случаях действует правило C — семь дней. Служебной памятки D нет ни в одном из четырёх списков.
