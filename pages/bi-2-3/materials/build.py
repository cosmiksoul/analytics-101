def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['stores.csv', 'months.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="Первые три ['Река', 'Маяк', 'Липа']\nСевер ['Маяк', 'Река']\nЦентр ['Парк', 'Липа']\nЮг ['Пруд', 'Порт']")
