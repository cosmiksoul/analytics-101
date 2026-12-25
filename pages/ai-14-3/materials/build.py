def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['releases.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="['M1', 'I2', 'min', 'sec', 'sec'] проверить источник и инструкцию\n['M1', 'I2', 'min', 'min', 'min'] проверить источник и инструкцию\n['M1', 'I1', 'min', 'min', 'min'] 42")
