def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['lines.csv', 'catalog.csv', 'calendar.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='До 5 2600\nПосле 5 2600\nБудний Книги 800\nБудний Неизвестно 400\nВыходной Неизвестно 800\nВыходной Книги 600\nСуббота 1400')
