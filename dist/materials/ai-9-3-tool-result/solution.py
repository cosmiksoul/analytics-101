import json

with open("events.json", encoding="utf-8") as file:
    events = json.load(file)

def inspect(case, limit):
    waiting = events["sent"].copy()
    for ms, tag, parcel, result in events[case]:
        if ms > limit or waiting.get(tag) != parcel:
            continue
        waiting.pop(tag)
        print(tag, parcel, result)
    for tag, parcel in waiting.items():
        print(tag, parcel, "истёк срок")

for limit in (150, 200):
    print(limit)
    inspect("fault", limit)

# В обоих запусках покупатель получит одно сообщение о вручении посылки P-82. На отметке 50 мс программа приняла ответ на вызов B, а на отметке 55 мс отбросила его копию. Сообщение о сбое по вызову A поступило на отметке 180 мс. При лимите 150 мс ожидание заканчивается раньше, а при 200 мс программа узнаёт о сбое источника. Ни один результат не доказывает, что в журнале нет посылки P-81.
