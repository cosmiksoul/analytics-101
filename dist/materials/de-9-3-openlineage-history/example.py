from collections import defaultdict
from lineage_events import events

forward, backward = defaultdict(set), defaultdict(set)
completed = []
for event in events():
    if event["eventType"] != "COMPLETE":
        continue
    completed.append(event["run"]["runId"])
    for source in event["inputs"]:
        for target in event["outputs"]:
            src, dst = source["name"], target["name"]
            forward[src].add(dst)
            backward[dst].add(src)

def walk(start, graph):
    seen, todo = {start}, [start]
    while todo:
        for item in graph[todo.pop()]:
            if item not in seen:
                seen.add(item)
                todo.append(item)
    return seen - {start}

file = "raw/2026-03-08/v1"
report = "dashboard/2026-03-08/v1"
bonus = "bonus/2026-03-08/v1"
current = {"dashboard/2026-03-08/v2", "dashboard/2026-03-09/v1", bonus}
previous = walk(report, backward)
affected = walk(file, forward)
print("inputs", sorted(previous))
print("all", sorted(affected))
print("current", sorted(affected & current))
assert len(set(completed)) == 7
assert previous == {file, "daily/2026-03-08/v1"}
assert affected == {"daily/2026-03-08/v1", report, bonus}
assert affected & current == {bonus}
