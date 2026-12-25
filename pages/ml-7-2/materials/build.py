def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['streets.csv', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='[ 1  1  1  1  1  0  0  0  0  0  0 -1]\n[ 0  0  0  0  0  1  1  1  1  1 -1 -1]\n[2 2 2 2 2 1 1 1 1 1 3 4]')
