import pandas as pd

issues = pd.read_csv("issues.csv")
events = pd.read_csv("events.csv")
key = ["order", "attempt"]
ends = events[events.state.isin(["delivered", "cancelled"])]
trips = issues.merge(ends, on=key, how="left", validate="one_to_one")
trips["state"] = trips.state.fillna("pending")
ok = trips.state == "delivered"
trips["minutes"] = (trips.end - trips.start).where(ok)
assert len(trips) == len(issues)
print(trips[key + ["state", "minutes"]].to_string(index=False))
print("Среднее, мин", trips.minutes.mean())
