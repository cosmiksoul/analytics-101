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

for t in ["11:15", "11:30", "11:35", "11:45"]:
    print(t, state(t))
