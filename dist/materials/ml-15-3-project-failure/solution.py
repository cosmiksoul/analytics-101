from sample import inputs, zones
from show import load, display, replay, audit
order = inputs("rollout")[1]
assert order["id"] == "1313"
model = load()
answers = [display(order, model, 130), display(order, model, 70),
           display(order, None, 70), display(order, load(), 70)]
assert [r["minutes"] for r in answers] == [29, 44, 38, 44]
for r in answers:
    print(r["source"], r["minutes"])
for current, outage in [(model,6),(model,0),(None,6)]:
    rows = replay(current,outage)
    for name, group in zones(rows):
        print(name, audit(group))
