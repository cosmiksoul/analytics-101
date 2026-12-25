def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['rebuild.py', 'tsne11.csv', 'tsne72.csv', 'orders.csv', 'umap72.csv', 'pca11.csv', 'umap11.csv', 'pca72.csv', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='3 0 108\n5 8 180\n7 14 252')
