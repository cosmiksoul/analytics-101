from bisect import bisect_left

# Порядок строк в таблице задаёт n. В условной странице по 100 строк.
def order(n):
    slot = (37*n + 17) % 1000
    buyer = 7 if slot < 400 else slot - 300
    return buyer, n//1000, n

rows = [order(n) for n in range(180_000)]
by_buyer = sorted(rows)
by_day = sorted((day, buyer, n) for buyer, day, n in rows)

def lookup(buyer, start, stop):
    lo = bisect_left(by_buyer, (buyer, start))
    hi = bisect_left(by_buyer, (buyer, stop))
    hits = [n for _, _, n in by_buyer[lo:hi]]
    pages = {n//100 for n in hits}
    a = bisect_left(by_day, (start,))
    b = bisect_left(by_day, (stop,))
    other = [n for _, key, n in by_day[a:b] if key == buyer]
    assert hits == other
    total = sum((2040, 2860, 4460)[(n+17)%3] for n in hits)
    return len(hits), b-a, len(pages), total

narrow = lookup(108, 66, 73)
wide = lookup(7, 0, 180)
print("Клиент, дата | Дата | Страницы данных | Сумма")
print(*narrow)
print(*wide)
assert narrow == (7, 7000, 7, 21580)
assert wide == (72000, 180000, 1800, 224640000)
