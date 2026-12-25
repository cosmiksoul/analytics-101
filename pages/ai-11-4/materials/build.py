def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['events.jsonl', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="5 v1 Старт —\n13 v1 Извлечено 4\n16 v1 Обработка 4\n20 v1 Чтение 4\n6 ['события', 'суммы']\n7 ['суммы']\n30 []")
