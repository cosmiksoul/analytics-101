def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['cards.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="[]\n[('C', 1.0), ('D', 0.894), ('B', 0.243)]\n[('B', 2)]\n[('A', 1.0), ('B', 0.97), ('D', 0.447)]")
