import json

deps = {"status": {"order"}, "point": {"order"},
        "close": {"point", "date"},
        "draft": {"status", "point", "close", "lang", "question"}}

def update(state, key, value):
    changed = {key}
    while True:
        more = {k for k, inputs in deps.items() if inputs & changed}
        if more <= changed:
            break
        changed.update(more)
    for name in changed - {key}:
        state.pop(name, None)
    state[key] = value
    state["version"] += 1
    return state

with open("checkpoint.json", encoding="utf-8") as file:
    state = json.load(file)
saved = json.dumps(update(state, "order", None))
restored = json.loads(saved)
print(restored)
print(update(restored, "order", "417"))
assert not set(deps).intersection(restored)

# После отзыва номера получаем версию 6. Без номера программа ждёт уточнения. После восстановления состояния и ввода 417 получаем версию 7. Можно проверить права и прочитать новую запись. В обеих версиях сохранены язык и вопрос покупателя. От заказа 416 не осталось ни статуса, ни пункта выдачи, ни времени закрытия, ни черновика.
