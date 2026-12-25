from compare import compare

for unit in ("segment", "clip", "device"):
    total, errors = compare(unit)
    print(unit, total)
    for name, clips in errors.items():
        print(name, total-len(clips), sorted(set(clips)))
