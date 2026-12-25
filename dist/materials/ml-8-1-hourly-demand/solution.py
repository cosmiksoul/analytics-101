import pandas as pd
from datetime import timezone, timedelta

zone = timezone(timedelta(hours=3))
d = pd.read_csv("hours.csv")
idx = pd.DatetimeIndex(pd.to_datetime(d.utc, utc=True)).tz_convert(zone)
full = pd.date_range("2026-03-02", periods=189, freq="h", tz=zone)
s = pd.Series(d.orders.to_numpy(), index=idx).reindex(full)
day, week, y = s.shift(24).tail(), s.shift(168).tail(), s.tail()
mixed = day.fillna(week)
print(day.isna().sum(), mixed.tolist())
print((mixed-y).abs().mean(), (week-y).abs().mean())
