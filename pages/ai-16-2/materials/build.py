def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['service.py', 'evaluate.py', 'rules.json', 'train.json', 'orders.json', 'dev.json', 'limits.json', 'brief.md', 'defense.md', 'control.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="base 10 16 0 False\nЦена 1.0 Время 230\nmodel 14 16 1 False\nЦена 1.9375 Время 400\n['C2', 'C4', 'C6', 'C9', 'C14'] ['C13']\nC13 ['rule', 3, 'P2', 0] ['ask', None, None, 0]\nC15 ['ask', None, None, 0] ['actual', 37, '84-actual', 0]")
