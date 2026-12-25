def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['month.csv', 'search.py', 'runs.txt', 'weather.py', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='линия ([3.66, 4.25, 3.063], 3.658, 0.484, [])\nдерево ([4.439, 4.445, 3.895], 4.259, 0.258, [])\nсетка (([3.582, 4.125, 2.968], 3.558, 0.473, [37, 60, 58]), 2, 1)\nслучайно (([3.824, 4.228, 3.356], 3.803, 0.356, [58, 22, 28]), 5, 6)')
