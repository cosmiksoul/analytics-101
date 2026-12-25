def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['base.csv', 'expected.csv', 'brief.md', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="('paid',) {'Парк': -2000, 'Река': -500, 'Сад': 500}\nПервый звонок: Парк\n('paid', 'void') {'Парк': 1000, 'Река': -500, 'Сад': 500}\nПервый звонок: Река")
