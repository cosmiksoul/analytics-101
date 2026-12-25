def build(m):
    m.versions = 'Расчёты проверены на Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Можно выполнить задание без кода прямо в браузере. Для проверки по таблицам откройте practice.md.'
    for file in ['orders.csv', 'daily.csv', 'practice.md', 'solution.py', 'events.csv']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='1017 -2860\n9360 6500 -2860')
