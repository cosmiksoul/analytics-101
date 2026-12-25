def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['events.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='150\nB P-82 вручена\nA P-81 истёк срок\n200\nB P-82 вручена\nA P-81 сбой источника')
