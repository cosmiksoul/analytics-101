def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['dev.csv', 'dev_labels.csv', 'sample.py', 'brief.md', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect="['1161', '1166']\n70\n(72, 11.33, 22) (72, 6.92, 5)")
