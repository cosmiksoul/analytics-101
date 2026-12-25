def build(m):
    m.versions = 'Расчёты проверены на Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Можно выполнить задание без кода прямо в браузере. Для проверки по таблицам откройте practice.md.'
    for file in ['orders.csv', 'daily.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='2026-03-06 -5720\n2026-03-07 0\n2026-03-08 1600\n49120 45000 -4120\n1017 -2860\n1068 4460')
