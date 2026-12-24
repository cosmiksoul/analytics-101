from collections import Counter

# Воскресенье, шесть отдельных поступлений, включая два равных чека.
checks = [(i, n) for i, n in enumerate([80, 50, 50, 70, 90, 60], 1)]


def pack(portion, keep_old):
    files = {"sat": [(0, 900)]}
    files.update({f"s{i}": [row] for i, row in enumerate(checks, 1)})
    before = set(files)
    after = {"sat"}
    for i in range(0, len(checks), portion):
        key = f"batch{i // portion}"
        files[key] = checks[i:i + portion]
        after.add(key)

    def content(paths):
        return Counter(row for name in paths for row in files[name])

    assert content(before) == content(after)
    active = before | after if keep_old else after
    candidates = sorted(set(files) - active)
    return len(after), len(active), candidates


for portion, keep in [(2, True), (3, True), (3, False), (6, False)]:
    now, active, unused = pack(portion, keep)
    print(portion, "две версии" if keep else "одна версия",
          now, active, len(unused))
    if unused:
        print("К проверке:", *unused)
assert pack(3, True) == (3, 9, [])
assert len(pack(3, False)[2]) == 6
