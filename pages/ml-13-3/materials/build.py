def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['orders.csv', 'quality.py', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect="0.9 ['A', 'E', 'F'] ['B', 'C', 'D'] []\n0.95 ['A', 'D', 'E', 'F'] ['B', 'C'] []")
