def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['promo.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Север 801 1200 120\nСевер 802 900 0\nЮг 804 1000 0\nСкидки, ₽ 120\nСевер по чекам 120 по магазину 210\nЮг по чекам 0 по магазину 0')
