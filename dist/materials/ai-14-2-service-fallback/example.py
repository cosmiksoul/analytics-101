import json
from itertools import product

with open("notice.json", encoding="utf-8") as file:
    texts = json.load(file)

def reply(hours, parcel):
    return texts["hours"][hours] + " " + texts["parcel"][parcel]

for h, p in product([0, 1], repeat=2):
    print(h, p, reply(h, p))
