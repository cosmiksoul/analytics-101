# День 0 — 1 января, день 66 — 8 марта. В сутках 1000 заказов.
prices = (2040, 2860, 4460)
orders = [prices[(n+17) % 3] for n in range(180_000)]
cancelled = set()

def sales(day):
    start = day * 1000
    return sum(orders[n] for n in range(start, start+1000)
               if n not in cancelled)

daily = {day: sales(day) for day in range(180)}
print("До отмены:", sum(daily[d] for d in range(90)))
assert sum(daily[d] for d in range(90)) == 280_800_000

def repair(numbers):
    # Номера в генераторе начинаются с 1 000 000.
    offsets = {key-1_000_000 for key in numbers}
    cancelled.update(offsets)
    days = {n//1000 for n in offsets}
    for day in days:
        daily[day] = sales(day)
    print("Дни:", sorted(days), "Проверено заказов:", 1000*len(days))
    assert all(daily[d] == sales(d) for d in days)

repair([1_066_000])
new = sum(daily[d] for d in range(90))
print("После отмены:", new)
assert new == sum(sales(d) for d in range(90)) == 280_795_540
repair([1_066_000, 1_066_001, 1_067_000, 1_069_000])
assert sum(daily[d] for d in range(90)) == sum(sales(d) for d in range(90))
