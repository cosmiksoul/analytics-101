def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['service.py', 'orders.json', 'client.py', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect="{'zone': 'new'} 38 rule\n{'km': None} 29 median\n{'unit': 'm'} 29 median\n{'route_ms': 100} 35 linear-v2\n{'route_ms': 101} 38 rule\n{'route_ms': 121} 29 median\nempty id rejected")
