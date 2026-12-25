def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['orders.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="Версия 2 {'рабочая': [1, 2, 3, 4, 5, 6], 'контроль': [11], 'отдельно': [7, 8, 9, 10]}\n(4, 5)\n(0, 1)")
