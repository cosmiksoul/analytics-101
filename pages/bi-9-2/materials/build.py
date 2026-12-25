def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['morning.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Север 84,0% К плану -16 Проверить True\nЗаказы, тыс. ₽ 40 44\nЮг 100,0% К плану 0 Проверить False\nВосток 109,1% К плану 10 Проверить False')
