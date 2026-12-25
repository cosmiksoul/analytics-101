import csv

with open("memory.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def address(order, minute):
    visible = [r for r in rows if r["order"] == order
               and int(r["minute"]) <= minute]
    if not visible:
        return None
    latest = max(visible, key=lambda r: int(r["version"]))
    return latest["address"]
state = {"82": {"note": "не звонить", "until": 9 + 15}}
for minute in (23, 24):
    if "82" in state and minute >= state["82"]["until"]:
        del state["82"]
    note = state.get("82", {}).get("note", "уточнить")
    print(minute, address("82", minute), note)


# Потерялось отрицание вместе с просьбой о звонке. До 14:24 для 82 доступно «не звонить». Ровно в 14:24 временное поле удаляется, а условие потребуется уточнить заново. Адрес Б по журналу не содержит такого указания.
