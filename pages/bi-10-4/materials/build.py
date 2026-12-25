def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['receipts.csv', 'daily.csv', 'timings.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="Заказы Первый 54 с\nЗаказы Повтор 11 с\nИтоги Первый 16 с\nИтоги Повтор 11 с\nreceipts.csv 1200 ['203', '205']\ndaily.csv 1200 ['Итог']")
