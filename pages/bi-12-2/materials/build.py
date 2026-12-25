def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['base.csv', 'expected.csv', 'acceptance.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect="17 Сад ['175'] 3000 1 из 1\n24 Сад ['246', '247'] 3500 1 из 2\n24 Сеть ['241', '242', '243', '244', '245', '246', '247'] 10000 5 из 7")
