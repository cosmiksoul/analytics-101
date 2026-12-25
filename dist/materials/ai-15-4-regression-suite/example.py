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

for fn in [exact, rule]:
    print(fn.__name__, [r["id"] for r in rows if fn(r) != r["want"]])
