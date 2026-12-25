def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['fold.ppm', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='(5, 5, 3) uint8 [5, 10, 140]\n5 140\n[[120. 120.   0.]\n [120. 120.   0.]\n [120. 120.   0.]]\n120.0\n(3, 3) 120.0 -150.0\n[[  20.   80. -100.]\n [  30.  120. -150.]\n [  20.   80. -100.]]\n(3, 3) 120.0 0.0\n[[  0. 120.   0.]\n [  0. 120.   0.]\n [  0. 120.   0.]]')
