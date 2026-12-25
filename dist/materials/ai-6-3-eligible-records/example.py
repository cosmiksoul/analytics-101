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

print(list(public_terms("Север", "2026-03-13", "2026-03-16")))
