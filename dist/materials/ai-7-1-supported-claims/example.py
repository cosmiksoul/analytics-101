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

inspect(bundle)
