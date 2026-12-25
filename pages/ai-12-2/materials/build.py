def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['load.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="120000\nТихий (['Сервис', 'Свой'], 84000.0)\nРемонт (['Сервис'], 140000.0)\nНедостаток мощности 8000")
