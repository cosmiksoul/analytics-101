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

# «Для заказа № 581 подтвердили вечерний рейс. Стоимость переноса мне ещё нужно уточнить». Подтверждение есть в D, расписание рейсов — в V, время заявки — в K. Чтобы по времени заявки определить цену, нужны ещё условия тарифа из R.
