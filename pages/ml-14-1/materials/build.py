def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['a.csv', 'b.csv', 'probe.csv', 'fit.py', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='4 [23.0, 31.0] 0.5 True\n5 [22.0, 32.0] 0.5 False')
