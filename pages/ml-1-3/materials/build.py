def build(m):
    m.versions = 'Примеры проверены на Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Прочитайте practice.md. После самостоятельной попытки откройте solution.py. В конце файла есть пояснение.'
    for file in ['deliveries.csv', 'new.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example1.py", "demo1")
    m.script("example2.py", "demo2")
    m.run(["python", "solution.py"], expect="MAE: 11.6 6.6\nСильная недооценка: ['504']\nЗаменить правило: False")
