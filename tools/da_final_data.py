"""Воспроизводимые учебные данные трёх частей итогового проекта DA."""
import csv
from pathlib import Path
from random import Random

ROOT = Path(__file__).resolve().parents[1]
FOLDERS = [ROOT / 'pages' / f'da-12-{n}' / 'materials' for n in (1, 2, 3)]


def save(folder, file, columns, rows):
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / file).open('w', encoding='utf-8', newline='') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(columns.split())
        writer.writerows(rows)


def make():
    rng = Random(1203)
    users, orders, events = [], [], []
    for week, group, visits, buyers, value in [
        (1, 'returning', 600, 120, 2000), (1, 'new', 400, 40, 1000),
        (2, 'returning', 200, 50, 2000), (2, 'new', 800, 120, 1000),
    ]:
        for i in range(visits):
            uid = 1001 + len(users)
            users.append((uid, week, group))
            if i < buyers:
                order = (5001 + len(orders), uid, value)
                orders.append(order)
                events.append((*order, 1, 'paid'))
    # Повтор передачи, полный возврат и отмена до оплаты. Файл намеренно перемешан.
    events.extend([events[-1], (5331, 2151, 2000, 1, 'paid'),
                   (5331, 2151, 2000, 2, 'refunded'), (5332, 2999, 1000, 1, 'cancelled')])
    rng.shuffle(events)
    first, second, third = FOLDERS
    for folder in (first, second):
        save(folder, 'visitors.csv', 'user_id week segment', users)
    save(first, 'events.csv', 'order_id user_id amount version status', events)
    save(second, 'orders.csv', 'order_id user_id amount', orders)
    # Отдельный рандомизированный пилот. Одна строка на каждого назначенного участника.
    pilots = [('A', int(i < 200)) for i in range(2000)] + [('B', int(i < 300)) for i in range(2000)]
    rng.shuffle(pilots)
    save(third, 'pilot.csv', 'user_id arm paid', ((i, *row) for i, row in enumerate(pilots, 3001)))


if __name__ == '__main__':
    make()
