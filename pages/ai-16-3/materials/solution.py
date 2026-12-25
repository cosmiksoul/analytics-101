from shift import start, step, action, restore, check

desk = start()
p = action()
first = step(desk, p)
print("До восстановления", check(desk))
desk.ready = False
print(step(desk, p))
restore(desk)
print("После восстановления", check(desk))
for _ in range(2):
    assert step(desk, p) == first
    print(first)
print(step(desk, p, slot="20–22"))
print(desk.changes)
assert desk.changes == [["U", "92", "18–20"]]

# По заказу 91 на экране стояло 27 минут, в пути посылка была 46 минут. В 15:05 по P3 храним двое суток. По 92 принят интервал 18–20, квитанция K1. Повторные запросы вернули ту же квитанцию. В журнале одна запись. Интервал 20–22 никто не подтвердил. Оставляем работу под надзором.
