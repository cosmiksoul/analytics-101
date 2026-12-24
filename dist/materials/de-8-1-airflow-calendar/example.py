from datetime import datetime, timedelta, timezone

local = timezone(timedelta(hours=3))
orders = {
    1082: "2026-03-08 10:25:42", 1017: "2026-03-08 16:54:49",
    1068: "2026-03-08 23:38:59", 2000: "2026-03-09 00:00:00",
}
times = {i: datetime.fromisoformat(t).replace(tzinfo=local)
         for i, t in orders.items()}
scheduled = datetime(2026, 3, 9, 6, tzinfo=local)
midnight = scheduled.replace(hour=0)
utc_end = scheduled.astimezone(timezone.utc).replace(hour=0)

def select(end):
    start = end - timedelta(days=1)
    keys = [i for i, t in times.items() if start <= t < end]
    print(start.astimezone(local), end.astimezone(local), keys)
    return keys

assert select(midnight) == [1082, 1017, 1068]
assert select(scheduled) == select(utc_end) == [1082, 1017, 1068, 2000]
