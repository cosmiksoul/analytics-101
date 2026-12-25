def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['areas.csv', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='   area  hour  n  mae  rate\nЗаречье    12  8  7.0   1.0\nЗаречье    19  2 12.0   1.0\n Остров    19  2 16.0   1.0\n  Центр    12  8  2.0   0.0\n  Центр    19  2  2.0   0.0\n3.82 0.091')
