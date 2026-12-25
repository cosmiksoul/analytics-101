def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['tariff.html', 'headers.csv', 'cells.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='Т-8 ред. 2 4 1 R1 C4 220 ₽/заказ —\nТ-8 ред. 2 4 1 R1 C5 40 ₽/кг S1\nЦентр Срочная 260\nТ-8 ред. 2 4 2 R3 C2 190 ₽/заказ —\nТ-8 ред. 2 4 2 R3 C3 40 ₽/кг S1\nЮг Обычная 230')
