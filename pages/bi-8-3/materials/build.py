def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['orders.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="Апрель 2000\n16 1000\n17 1000\nЖдём ['86'] 1000\nОткрыто ['86'] 1000\nНомера совпали True\nПодмена ['87', '88'] 1000")
