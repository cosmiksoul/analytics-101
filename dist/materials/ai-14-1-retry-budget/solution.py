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

plan(200)
plan(201)

# При паузе 200 мс первое чтение занимает отрезок от 200 до 700 мс, второе — от 900 до 1 400 мс. На ответ остаётся 600 мс, так что программа успеет к 2 000 мс. При паузе 201 мс второе чтение могло бы закончиться на отметке 1 401 мс. Поэтому уже на отметке 700 мс программа отказывается от повтора и сразу готовит запасной ответ. Он будет готов к 1 300 мс.
