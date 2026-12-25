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


# Из заметки пропала просьба не звонить. В 14:23 оператор ещё видит её в отдельном поле заказа 82. Ровно в 14:24 программа удаляет поле. В записи об адресе Б этой просьбы нет. Если исходное сообщение недоступно, придётся снова спросить покупателя, можно ли ему звонить.
