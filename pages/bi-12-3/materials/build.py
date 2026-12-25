def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['base.csv', 'expected.csv', 'partial.csv', 'fixed.csv', 'decision.md', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='partial.csv отложить обновление\nСеть [10000, 10000] 0 оплачено 24 мая: 5 из 7\nПарк [3000, 3000] 0 оплачено 24 мая: 2 из 3\nРека [4000, 3500] -500 оплачено 24 мая: 2 из 2\nСад [3000, 3500] 500 оплачено 24 мая: 1 из 2')
