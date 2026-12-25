def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['shift.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="{'К1': 'верно', 'К2': 'источник', 'К3': 'верно', 'К4': 'верно', 'К5': 'верно'} 4 из 5\n['П2', 'Р1', 'М4', 'И3', 'код 1']")
