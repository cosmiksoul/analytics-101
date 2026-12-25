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

# По заказу 91 покупателю показали 27 минут, а поездка заняла 46 минут. В 15:05 по правилу P3 срок хранения составляет двое суток. Для заказа 92 подтвердили доставку с 18:00 до 20:00. Оба повтора вернули квитанцию K1, а в журнале осталось одно изменение. Интервал с 20:00 до 22:00 покупатель не подтверждал. Продолжаем работу под надзором сотрудника.
