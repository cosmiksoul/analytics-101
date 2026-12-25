import pandas as pd

stock = pd.read_csv("stock.csv")
events = pd.read_csv("events.csv")
key = ["user", "item"]
pairs = stock[stock.available == 1].set_index(key).copy()
window = events[events.minute.between(0, 59)]
for event, name in [("show", "shown"), ("buy", "bought")]:
    seen = window[window.action == event].set_index(key).index
    pairs[name] = pairs.index.isin(seen)
pairs["label"] = pairs.bought.astype("Int64").where(pairs.shown)
print(pairs.reset_index().to_string(index=False))
