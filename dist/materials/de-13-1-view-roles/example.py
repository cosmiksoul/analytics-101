direct = {"daily"}
groups = {"support": {"receipt"}}
member = {"support"}

def visible():
    return direct.union(*(groups[name] for name in member))

print("До", sorted(visible()))
direct.discard("receipt")
print("Прямой отзыв", sorted(visible()))
assert "receipt" in visible()
member.remove("support")
print("Без группы", sorted(visible()))
assert visible() == {"daily"}
