def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['checkpoint.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="{'order': None, 'lang': 'ru', 'question': 'Выдача сегодня', 'date': '2026-06-08', 'version': 6}\n{'order': '417', 'lang': 'ru', 'question': 'Выдача сегодня', 'date': '2026-06-08', 'version': 7}")
