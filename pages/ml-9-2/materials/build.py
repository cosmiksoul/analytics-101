def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['catalog.csv', 'baskets.csv', 'next.csv', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect="['B', 'C', 'E'] 0.5\n['E', 'F', 'C'] 0.5\n['B', 'C', 'E', 'F'] 1.0")
