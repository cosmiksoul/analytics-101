import csv

def calculate(path, day):
    with path.open(encoding="utf-8-sig", newline="") as source:
        data = csv.DictReader(source)
        if not data.fieldnames:
            raise ValueError("нет заголовка")
        if data.fieldnames != ["order_id", "day", "status", "amount"]:
            raise ValueError("неверные столбцы")
        selected = [row for row in data if row["day"] == day.isoformat()]
    if not selected:
        raise ValueError("нет строк за день")
    if any(r["status"] not in {"paid", "cancelled"} or not (r["amount"] or "").isdecimal() for r in selected):
        raise ValueError("неизвестный статус или сумма")
    return len(selected), sum(int(r["amount"]) for r in selected if r["status"] == "paid")
