def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['ranking.csv', 'lengths.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="1 1 [50, 45, 30, 30]\n2 ['B', 'C']\n3 ['D']\n4 ['F']\n2 1 [70, 80, 55, 75]\n2 ['C']\n3 ['D']\n4 ['F']\n3 1 [100, 130, 105, 125]\n2 ['C']\n3 ['D']\n4 ['F']\n4 3 [145, 150, 150, 160]\n4 ['F']")
