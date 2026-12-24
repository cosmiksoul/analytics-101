from decimal import Decimal as D

# Все ставки в условных баллах.
READ, HOUR = D("0.05"), D("3")
STORAGE, TRANSFER = D("0.02"), D("0.10")
RUN_LIMIT, MONTH_LIMIT = 100, D("60")


def estimate(daily_gib=4, runs_day=1, year_runs=0, partitions=1):
    stock = daily_gib * 365
    runs = runs_day * 30
    reads = daily_gib * partitions * runs + stock * year_runs
    minutes = 2 * runs + 90 * year_runs
    base = stock * STORAGE + 10 * TRANSFER
    by_read = base + reads * READ
    by_time = base + D(minutes) / 60 * HOUR
    largest = max(daily_gib * partitions, stock if year_runs else 0)
    return reads, minutes, by_read, by_time, largest <= RUN_LIMIT


for kwargs in [{}, {"year_runs": 1}, {"runs_day": 24},
               {"daily_gib": 8}, {"partitions": 7}]:
    size, minutes, scan, hours, fits = estimate(**kwargs)
    print(size, minutes, f"{scan:.2f}", f"{hours:.2f}",
          "запрос", fits, "месяц по чтению", scan <= MONTH_LIMIT)
assert estimate() == (120, 60, D("36.20"), D("33.20"), True)
assert estimate(year_runs=1)[2:] == (D("109.20"), D("37.70"), False)
