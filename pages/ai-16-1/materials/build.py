def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['service.py', 'evaluate.py', 'rules.json', 'train.json', 'orders.json', 'dev.json', 'limits.json', 'brief.md', 'defense.md', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="D7 ['human', None, None, 0]\nD8 ['denied', None, None, 0]\nD11 ['move', '18–20', 'K1', 0]\nИтог 9 из 12\nУточнения и передача 5")
