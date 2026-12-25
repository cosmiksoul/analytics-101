def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['sunday.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="['Р1', 'Р2', 'Р3', 'Р4'] 7200\n['Р1', 'Р2'] 5000\n['Р1', 'Р2'] 5000\n['Р1'] 4000")
