from sample import zones, read
from show import load, replay, audit, write_log

rows = replay(load(), outage=6)
write_log(rows)
logged = read("shown")
for r in logged[:2]:
    print(r["id"], r["source"], r["minutes"])
print(audit(logged, "2026-03-17T00:00"))
print(audit(logged))
for name, group in zones(logged):
    print(name, audit(group))
