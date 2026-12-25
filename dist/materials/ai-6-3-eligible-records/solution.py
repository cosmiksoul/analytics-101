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

# На «Севере» для покупки от 15 марта получаем A и три дня, для 16 марта B и пять дней. На «Юге» обеим покупкам соответствует C и семь дней. Памятка D исключена во всех четырёх случаях.
