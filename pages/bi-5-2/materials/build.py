def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['pickup.csv', 'targets.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Север 1249.8 тыс. ₽\nПлан 1250000 ₽, разница -200 ₽ без премии\nПлан 1249800 ₽, разница +0 ₽ премия\nЮг 1250.1 тыс. ₽\nПлан 1250000 ₽, разница +100 ₽ премия\nПлан 1249800 ₽, разница +300 ₽ премия')
