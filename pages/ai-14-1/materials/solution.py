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

# В первом случае чтения идут с 200 до 700 и с 900 до 1400 мс. Ответ готов к 2000. Во втором случае после первой попытки планировщик сразу выбирает запасной ответ к 1300 мс. Несостоявшаяся пауза не оплачивается временем.
