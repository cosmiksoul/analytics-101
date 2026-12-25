def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['storage.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="Север 2026-03-15 [('A', '3')]\nСевер 2026-03-16 [('B', '5')]\nЮг 2026-03-15 [('C', '7')]\nЮг 2026-03-16 [('C', '7')]")
