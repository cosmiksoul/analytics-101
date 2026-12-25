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

# В каждом запуске проходит одно вручение B. Вторая копия приходит после закрытия строки. При 150 мс для A истёк срок, при 200 мс известен сбой источника. Ни один исход не позволяет написать, что P-81 отсутствует в журнале.
