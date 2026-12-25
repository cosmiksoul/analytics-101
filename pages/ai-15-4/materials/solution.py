import json

with open("family.json", encoding="utf-8") as file:
    rows = json.load(file)

def exact(r):
    return "shown" if r["q"] == "Сколько мне обещали?" else "actual"

def rule(r):
    q = r["q"].lower()
    shown = "обещали" in q or "экране" in q
    actual = "поездка" in q
    if shown == actual:
        return "ask"
    key = "shown" if shown else "actual"
    return key if r[key] is not None else "ask"

for q, want in [("Сколько заняла поездка, которую я видел на экране?", "ask"),
                ("Меня интересует поездка", "actual")]:
    row = dict(rows[0], q=q)
    print(q, exact(row), rule(row), want)

# На первой фразе точное сравнение выбирает факт, а правило видит оба признака и предлагает уточнить. На второй оба выбирают факт. Здесь осторожный ответ принят по условию. Его полезность для покупателя нужно проверить отдельно.
