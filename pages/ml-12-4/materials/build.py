def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['frames.csv', 'stream.py', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect="0 ([], [], {'A': 300, 'C': 300, 'E': 0}, 200)\n1 ([], ['D'], {'A': 100, 'C': 400, 'E': 100}, 200)\n2 (['C', 'E'], ['B', 'D'], {'A': 200}, 200)")
