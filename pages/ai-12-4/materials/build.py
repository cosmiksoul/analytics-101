def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['marks.csv', 'train.csv', 'candidates.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='Исключён K11\nИсключён K12\nИсключён K13\nОсталось 10\nadapter 9\nexamples 8')
