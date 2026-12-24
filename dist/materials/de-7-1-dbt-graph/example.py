from graphlib import TopologicalSorter, CycleError

parents = {
    "stg_events": [],
    "latest": ["stg_events"],
    "daily": ["latest"],
    "paid_orders": ["latest"],
}

def branch(start, edges):
    found = {start}
    todo = [start]
    while todo:
        for node in edges[todo.pop()]:
            if node not in found:
                found.add(node)
                todo.append(node)
    order = TopologicalSorter(parents).static_order()
    return [node for node in order if node in found]

children = {n: [] for n in parents}
for name, inputs in parents.items():
    for item in inputs:
        children[item].append(name)

daily = branch("daily", parents)
latest = branch("latest", children)
print("+daily", daily)
print("latest+", latest)
assert daily == ["stg_events", "latest", "daily"]
assert set(latest) == {"latest", "daily", "paid_orders"}

parents["latest"].append("daily")
try:
    list(TopologicalSorter(parents).static_order())
except CycleError:
    print("cycle: latest -> daily -> latest")
else:
    raise AssertionError("cycle missed")
