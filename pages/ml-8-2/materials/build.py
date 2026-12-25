def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['evenings.csv', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='spike [10, 10, 10, 10, 10] 4\nspike [10, 30, 10, 10, 10] 8\nspike [15, 12, 11, 10, 10] 3.6\nstep [10, 10, 10, 10, 10] 20\nstep [10, 30, 30, 30, 30] 4\nstep [15, 12, 11, 10, 10] 18.4')
