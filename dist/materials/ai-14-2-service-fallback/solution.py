import json
from itertools import product

with open("notice.json", encoding="utf-8") as file:
    texts = json.load(file)

def reply(hours, parcel):
    return texts["hours"][hours] + " " + texts["parcel"][parcel]

for h, p, fresh in product([0, 1], repeat=3):
    text = reply(h, p and fresh)
    assert ("17:32" in text) == bool(p and fresh)
    if h and p:
        print(fresh, text)
print("Проверены все 8 сочетаний")

# При работающем, но отстающем журнале оставляем только часы работы и предупреждение. Время приёма появляется после подтверждения свежести. Запись об ответившей службе отдельно от этого признака недостаточна.
