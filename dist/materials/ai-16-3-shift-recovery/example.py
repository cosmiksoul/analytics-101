from shift import start, step, probes, restore, check

desk = start()
for phase in ["Старая копия", "Новая копия"]:
    if phase == "Новая копия":
        restore(desk)
    print(phase, check(desk))
    for q in probes():
        print(step(desk, q))
