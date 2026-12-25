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

inspect("normal", 200)
