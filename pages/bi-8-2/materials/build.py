def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['orders.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Юг\nТочка 500 / 2000 25,00%\nСеть 500 / 6000 8,33%\nСевер\nТочка 2500 / 4000 62,50%\nСеть 2500 / 6000 41,67%')
