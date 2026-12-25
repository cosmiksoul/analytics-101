def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['lift-2.html', 'lift-3.html', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="lift-2.html#p4 (False, True, '4. Лёгкий', 'Подъём бесплатный до шестого этажа включительно.')\nlift-3.html#p5 (True, True, '5. Плюс', 'Подъём бесплатный до восьмого этажа включительно.')\nlift-3.html#p4 (True, True, '4. Лёгкий', 'Подъём бесплатный до третьего этажа включительно.')\nlift-3.html#p6 Пункт отсутствует")
