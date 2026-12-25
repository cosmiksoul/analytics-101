def build(m):
    m.versions = 'Расчёты проверены на Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Можно выполнить задание без кода прямо в браузере. Для проверки по таблицам откройте practice.md.'
    for file in ['orders.csv', 'daily.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='6 11\nПо заказам 54.55%\nПо дням 58.33%')
