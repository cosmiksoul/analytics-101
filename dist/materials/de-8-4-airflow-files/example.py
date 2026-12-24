expected = ["north", "south", "web"]

def publish(results):
    names = [name for name, _ in results]
    total = sum(amount for _, amount in results)
    complete = (bool(expected) and len(set(expected)) == len(expected)
                and sorted(names) == sorted(expected))
    print(names, total, "ready" if complete else "blocked")
    return total if complete else None

partial = [("north", 2040), ("web", 4460)]
assert publish(partial) is None
assert publish(partial + [("south", 0)]) == 6500
assert publish(partial + [("north", 2040)]) is None
assert publish([("north", 2040), ("south", 0)]) is None
