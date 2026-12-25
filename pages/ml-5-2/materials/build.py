def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['month.csv', 'forest.py', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='2 1 4.99 2.58 32.88\n2 4 4.5 1.43 35.36\n2 8 4.43 0.86 36.23\n2 16 4.37 0.44 37.22\n2 32 4.4 0.27 37.14')
