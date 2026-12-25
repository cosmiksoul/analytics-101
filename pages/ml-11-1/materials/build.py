def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['tickets.csv', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect="word MultinomialNB [2]\n['нет доставки'] 0 0\nword LogisticRegression [2, 7]\n['нет доставки'] 0 1\nchar_wb MultinomialNB [2]\n['нет доставки'] 16 0\nchar_wb LogisticRegression [2]\n['нет доставки'] 16 0")
