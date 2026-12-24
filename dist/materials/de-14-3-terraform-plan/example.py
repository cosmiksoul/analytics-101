def plan(saved, actual, desired):
    if saved is None:
        return "создать", (1, 0, 0)
    if actual != saved:
        return "восстановить", (1, 0, 0)
    if saved != desired:
        return "заменить", (1, 0, 1)
    return "оставить", (0, 0, 0)


first = ("de-demo-v1.txt", "shop=17")
second = ("de-demo-v2.txt", "shop=17")
for args in [(None, None, first), (first, first, first), (first, first, second),
             (first, (first[0], "shop=18"), first)]:
    print(*plan(*args))
assert plan(first, first, second)[1] == (1, 0, 1)
assert plan(first, None, first)[1] == (1, 0, 0)
