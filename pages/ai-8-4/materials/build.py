def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['timeline.csv', 'case.txt', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="11:41 {'M': '14:00–16:00'} {'R2': '16:50'}\n11:42 {'M': '14:00–16:00'} {'R2': '16:50', 'F': '17:20'}\nСверить ['F', 'R2']")
