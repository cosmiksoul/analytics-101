def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['orders.csv', 'items.csv', 'payments.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Заказы 2\nПозиции 2\nПредметы 4\nПлатежи 2\nТовары 1400\nПоступления 1400')
