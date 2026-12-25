import csv

with open("timeline.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def state(now):
    visible = [r for r in rows if r["visible"] <= now]
    replaced = {r["replaces"] for r in visible if r["replaces"]}
    promise = {}
    forecasts = {}
    for r in visible:
        if r["id"] in replaced:
            continue
        if r["event"] == "promise":
            promise[r["id"]] = r["value"]
        elif r["event"] == "forecast":
            forecasts[r["id"]] = r["value"]
    return promise, forecasts

for t in ["11:41", "11:42"]:
    shown, current = state(t)
    print(t, shown, current)
    if len(set(current.values())) > 1:
        print("Сверить", sorted(current))

# В 11:41 оператор видит письмо M и действующий прогноз R2 на 16:50. В 11:42 приходит файл F с прогнозом на 17:20. Покупателю можно ответить «При оформлении вам сообщили интервал с 14:00 до 16:00. Текущие оценки расходятся, я уточню время у диспетчера». Записка сотруднику — «918-А. Сверьте R2 на 16:50 и F на 17:20, лист 1, строка 8. Оба расчёта сделаны в 11:30. Какой действует?»
