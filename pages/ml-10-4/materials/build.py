def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['shifts.csv', 'shifts.py', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='1 [0.133, 0.904]\n100 [0.063, 0.134]\n2.82\ntensor([[21.0200],\n        [30.4800],\n        [30.2700],\n        [39.7300],\n        [38.5800],\n        [43.5600]])\n3.0\n6 8.44')
