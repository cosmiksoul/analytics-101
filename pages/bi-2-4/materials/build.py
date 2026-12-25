def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['plans.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Маяк план 80 тыс. ₽, точно 0 тыс. ₽\nРека план 80 тыс. ₽, выше +8 тыс. ₽\nЛипа план 80 тыс. ₽, точно 0 тыс. ₽')
