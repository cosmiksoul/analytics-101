import json

with open("limits.json", encoding="utf-8") as file:
    cfg = json.load(file)

def plan(gap):
    now = cfg["input"]
    stop = cfg["deadline"] - cfg["answer"]
    for i in range(cfg["count"]):
        pause = gap if i else 0
        if now + pause + cfg["wait"] > stop:
            break
        now += pause
        print(i + 1, now, now + cfg["wait"])
        now += cfg["wait"]
    print("Ответ к", now + cfg["answer"])

plan(cfg["gap"])
