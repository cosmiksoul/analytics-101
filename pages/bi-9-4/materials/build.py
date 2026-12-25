def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['visits.csv', 'notes.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="Версия 1 Верно 2 Самостоятельно 1\nВ срок самостоятельно 0 из 3\nЗачтены []\nВерсия 2 Верно 3 Самостоятельно 3\nВ срок самостоятельно 2 из 3\nЗачтены ['А', 'Б']")
