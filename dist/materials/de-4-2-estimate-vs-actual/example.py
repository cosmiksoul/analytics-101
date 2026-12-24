from pathlib import Path
import re

# Читаем именно приложенный текстовый формат PostgreSQL 16.
saved = Path("plan.txt").read_text(encoding="utf-8")
plans = saved.split("QUERY PLAN")[1:]
pattern = re.compile(r"rows=(\d+).*actual rows=(\d+) loops=(\d+)")

def counts(plan, node):
    line = next(s for s in plan.splitlines() if node in s)
    estimate, rows, loops = map(int, pattern.search(line).groups())
    return estimate, rows, loops

for step, plan in enumerate(plans):
    expected, actual, loops = counts(plan, "Bitmap Heap Scan on orders")
    print("Оценка и факт:", expected, actual, "отношение", round(actual/expected, 2))
    assert actual == 60_180 and loops == 1
    join = "Nested Loop" if step == 0 else "Hash Join"
    _, total, _ = counts(plan, join)
    assert total == 2*actual
    hit, read = map(int, re.search(r"local hit=(\d+) read=(\d+)", plan).groups())
    print(join, "строк:", total, "обращений:", hit+read)

_, rows, loops = counts(plans[0], "Index Scan using line_ref")
print("Позиции:", rows, "×", loops, "=", rows*loops)
assert (rows, loops) == (2, 60_180)
