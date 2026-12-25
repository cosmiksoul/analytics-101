def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['receipts.csv', 'north.csv', 'south.csv', 'network.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="north.csv ['order', 'day', 'point', 'amount'] 1200\n[('203', 'Север', '500'), ('205', 'Север', '700')]\nsouth.csv ['order', 'day', 'point', 'amount'] 800\n[('204', 'Юг', '500'), ('206', 'Юг', '300')]\nnetwork.csv ['day', 'point', 'amount'] 2000\n[('Итог', 'Север', '1200'), ('Итог', 'Юг', '800')]")
