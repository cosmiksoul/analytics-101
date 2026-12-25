def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['parcels.csv', 'boxes.py', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='False A [0, 1, 0, 1, 0, 1]\nFalse B [0, 0, 0, 0, 0, 0]\nTrue A [0, 1, 0, 1, 0, 1]\nTrue B [0, 0, 0, 0, 0, 0]')
