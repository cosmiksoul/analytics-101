def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['bench.py', 'measure.csv', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='full 1 7 22.4 False\nfull 2 18 23.8 False\nfull 4 38 23.8 False\nfull 8 78 23.8 False\nint8 1 5 16.0 True\nint8 2 15 16.0 True\nint8 4 35 17.0 False\nint8 8 73 17.0 False\nsmall 1 3 9.6 False\nsmall 2 13 9.6 False\nsmall 4 32 9.6 False\nsmall 8 69 10.2 False')
