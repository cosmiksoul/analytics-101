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

old, new = data["packages"]
for package in [new[:2]+old[2:3]+new[3:], new[:2]+old[2:], old]:
    print(package, check(*package))

# В обоих вариантах проверка источника остановит обработку ещё до проверки схемы. И2 передаёт секунды, а П1 ожидает минуты. Если сохранилась старая выписка, можно вернуть комплект М1, И1, П1, С1 и К1. Для работы с действующим журналом сначала проверьте, как этот комплект прочитает новые события.
