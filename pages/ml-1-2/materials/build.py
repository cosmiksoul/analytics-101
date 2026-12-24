def build(m):
    m.versions = 'Примеры проверены на Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Прочитайте practice.md. После самостоятельной попытки откройте solution.py. В конце файла есть пояснение.'
    for file in ['train.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example1.py", "demo1")
    m.script("example2.py", "demo2")
    m.run(["python", "solution.py"], expect='Дальние: 38 47.2\nРовно 3 км: 38\nMAE: 7.8')
