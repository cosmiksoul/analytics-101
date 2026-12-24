events = [("A", 100), ("B", 70), ("A", 40), ("B", 60), ("A", 20), ("B", 50)]


def recover(every, crash_after):
    sums = {"A": 0, "B": 0}
    pos, reads, repeats = 0, 0, []
    saved = (0, sums.copy())
    writes = []
    while pos < len(events):
        key, amount = events[pos]
        sums[key] += amount
        writes.append((pos, amount))  # Внешний журнал без защиты от повтора.
        reads += 1
        pos += 1
        if pos % every == 0:
            saved = (pos, sums.copy())
        if reads == crash_after:
            offset, state = saved
            repeats = list(range(offset + 1, pos + 1))
            pos, sums = offset, state.copy()
    return repeats, sums, sum(amount for _, amount in writes)


for args in [(3, 5), (2, 5), (3, 3), (6, 5)]:
    repeated, result, external = recover(*args)
    print(*args, repeated, result["A"], result["B"], external)
    assert result == {"A": 160, "B": 180}
assert recover(3, 5)[2] == 420
