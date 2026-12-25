import json

with open("releases.json", encoding="utf-8") as file:
    data = json.load(file)

def check(model, source, prompt, schema, reader):
    unit, value = data["index"][source]
    if model != "M1" or unit != prompt:
        return "проверить источник и инструкцию"
    if prompt != schema or schema != reader:
        return "несовместимое поле"
    return value / 60 if reader == "sec" else value

for package in data["packages"]:
    print(check(*package))
