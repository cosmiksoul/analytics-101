def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['pairs.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="6 [(8, 4, 'first'), (6, 5, 'rule'), (3, 6, 'second')] second\n5 [(8, 4, 'first'), (6, 5, 'rule')] rule")
