"""Учебная смена. В журнале только синтетические записи."""
from copy import deepcopy
from service import Desk, read


def step(desk, row, **kw):
    req = dict(row["request"], **kw)
    result = desk.serve(req, row["session"])
    return result["public"]["kind"], result["public"]["value"], result["source"]


def start():
    # После отказа на контроле работает прежний словарь на ограниченном пути.
    desk = Desk("base")
    desk.orders.update(read("shift-orders"))
    return desk


def user():
    return dict(user="U", orders=["91", "92"], at="15:05")


def probes():
    return [
        {"session": user(), "request": {"order": "91", "text": "Сколько показали?"}},
        {"session": user(), "request": {"order": "91", "text": "Сколько ехала посылка?"}},
        {"session": user(), "request": {"order": "91", "text": "Какой срок хранения?"}},
        {"session": user(), "request": {"order": "93", "text": "Сколько показали?"}},
    ]


def restore(desk):
    # Не заменяем журнал ранее исполненных действий при смене справочника.
    desk.policies = read("shift-rules")
    desk.orders["91"] = read("restored")["91"]
    desk.ready = desk.copies = True


def check(desk):
    expected = [("shown", 27, "91-shown"), ("actual", 46, "91-actual"),
                ("rule", 2, "P3"), ("denied", None, None)]
    return [step(desk, p) for p in probes()] == expected


def action():
    ctx = dict(user(), confirmed=dict(id="S9", args=["U", "92", "18–20"], expires="15:30"))
    return dict(session=ctx, request=dict(order="92", text="Хочу перенести доставку", slot="18–20"))


def rehearse():
    desk = start()
    p = action()
    pending = deepcopy(p)
    pending["session"].pop("confirmed")
    assert step(desk, pending)[0] == "confirm"
    assert step(desk, p, slot="20–22")[0] == "confirm"
    assert not desk.changes
    print("Без точного подтверждения", len(desk.changes))
    first = step(desk, p)  # Программа выполнила действие, но клиент не получил квитанцию.
    desk.ready = desk.copies = False
    assert step(desk, p)[0] == "human"
    print("При сбое", [step(desk, q)[0] for q in probes()])
    desk.ready = desk.copies = True
    assert not check(desk)
    print("Старая копия", [step(desk, q) for q in probes()])
    restore(desk)
    assert check(desk)
    print("После сверки", [step(desk, q) for q in probes()])
    again = step(desk, p)
    assert first == again == ("move", "18–20", "K1")
    assert desk.changes == [["U", "92", "18–20"]]
    print("Повтор", again, "записей", len(desk.changes))


if __name__ == "__main__":
    rehearse()
