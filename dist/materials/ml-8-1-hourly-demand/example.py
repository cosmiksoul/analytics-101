import pandas as pd
from datetime import timezone, timedelta

zone = timezone(timedelta(hours=3))
raw = pd.read_csv("hours.csv")
idx = pd.DatetimeIndex(pd.to_datetime(raw.utc, utc=True)).tz_convert(zone)
assert idx.is_unique
full = pd.date_range("2026-03-02", periods=189, freq="h", tz=zone)
s = pd.Series(raw.orders.to_numpy(), index=idx).reindex(full)
print(len(s), s.isna().sum())
table = pd.DataFrame({"fact": s, "day": s.shift(24), "week": s.shift(168)})
test = table.iloc[-5:-1]
print(test)
common = test.dropna()
print(common[["day", "week"]].sub(common.fact, axis=0).abs().mean())
