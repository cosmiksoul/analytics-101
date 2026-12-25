def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['lists.csv', 'preferences.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="['C', 'A', 'B'] B 36\n['A', 'C', 'D'] D 36\n['A', 'C', 'B', 'E'] B 72")
