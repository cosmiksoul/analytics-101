def build(m):
    m.versions = 'Для примеров достаточно стандартной библиотеки Python. Вывод проверен на Python 3.11.'
    m.extra = 'Условие задания и описание данных находятся в practice.md. Пройти урок можно и без программирования.'
    for file in ['events.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example.py","demo")
    m.run(["python", "solution.py"], expect='Заказы 801 803 Итого 1700\nОплаты 801 803 806 Итого 2400\n802 заказы и оплаты, ₽ 0 0\n803 заказы и оплаты, ₽ 500 500')
