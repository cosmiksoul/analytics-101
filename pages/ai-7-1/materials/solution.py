import json

with open("claims.json", encoding="utf-8") as file:
    claims = json.load(file)
with open("bundle.json", encoding="utf-8") as file:
    bundle = json.load(file)

def inspect(records):
    for text, keys in claims.items():
        missing = set(keys) - set(records)
        if missing:
            print(text, "— нет", sorted(missing))
        else:
            print(text, "— опора", keys)

bundle.pop("R")
bundle["D"] = "№ 581, вечерний рейс подтверждён"
inspect(bundle)

# «Для заказа № 581 подтверждён вечерний рейс. Стоимость переноса мне пока нужно уточнить». У статуса есть D, часы рейсов можно назвать по V, время заявки по K. Без R не удастся проверить цену по условиям тарифа.
