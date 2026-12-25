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

# Пока журнал отстаёт, можно сообщить часы работы и предупредить, что приём посылки ещё не удалось подтвердить. Время приёма появится, когда программа установит, что сведения актуальны. Сам факт, что журнал снова отвечает, этого не гарантирует.
