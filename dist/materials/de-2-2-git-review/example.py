rows = [("cancelled", 2860), ("paid", 4460), ("paid", 2040)]

def before(rows):
    return sum(amount for status, amount in rows)

def after(rows):
    return sum(amount for status, amount in rows if status == "paid")

old, new = before(rows), after(rows)
print("До", old, "после", new, "убрали", old - new)
assert (old, new, old - new) == (9360, 6500, 2860)
