def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['notice.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='0 П7 работает до 20:00. Статус уточняем.\n1 П7 работает до 20:00. Приняли в П7 в 17:32.\nПроверены все 8 сочетаний')
