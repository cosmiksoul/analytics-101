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
print(update(state, "order", "417"))
