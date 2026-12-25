def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['receipt.html', 'readings.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="D ('Прочитано минус расчёт', 0)\nОтличаются от A ['battery_qty', 'discount']\nE ('Не видна скидка', '930')\nОтличаются от A ['discount']\nСтрока 5 160 200")
