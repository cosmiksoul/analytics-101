def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['morning.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Широкий Восток 20 мая 120 тыс. ₽ 109,1% плана\nУзкий Восток 20 мая 109,1% плана 120 тыс. ₽\nПотеряно []\nФайлы 3 из 3\nПлан 110 Заказы 75 45 тыс. ₽\nНиже 90% False')
