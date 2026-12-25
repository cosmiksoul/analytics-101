import pandas as pd

s = pd.read_csv("stock.csv")
e = pd.read_csv("events.csv")
for user, rows in s[s.available == 1].groupby("user"):
    visit = e[(e.user == user) & e.minute.between(0, 89)]
    shown = set(visit[visit.action == "show"].item)
    bought = set(visit[visit.action == "buy"].item)
    print(user, len(shown & bought), len(shown - bought),
          len(set(rows.item) - shown))
