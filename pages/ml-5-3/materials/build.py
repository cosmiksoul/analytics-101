def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['pair.csv', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='[24.5, 24.5, 24.5, 33.5, 33.5, 33.5] 15.583\n[21.25, 21.25, 26.125, 35.125, 35.125, 35.125] 7.865\n[16.0, 22.0, 22.0, 34.0, 40.0, 40.0] 8.333')
