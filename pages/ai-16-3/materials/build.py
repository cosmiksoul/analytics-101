def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['service.py', 'evaluate.py', 'rules.json', 'train.json', 'orders.json', 'dev.json', 'limits.json', 'brief.md', 'defense.md', 'shift.py', 'shift-orders.json', 'restored.json', 'shift-rules.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="До восстановления False\n('human', None, None)\nПосле восстановления True\n('move', '18–20', 'K1')\n('move', '18–20', 'K1')\n('confirm', None, None)\n[['U', '92', '18–20']]")
