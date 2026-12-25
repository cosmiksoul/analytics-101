def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['facts.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='13 мая выдача на Лесной, 7 до 18:00 [1, 1] True\nНа Лесной, дом 7, 13 мая выдаём до шести вечера [1, 1] True\n13 мая выдача на Лесной, 7 до 19:00 [1, -1] False')
