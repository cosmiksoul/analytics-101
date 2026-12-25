def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['pairs.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="1 ['4', '5']\n-1 ['9']\n0 ['1', '2', '3', '6', '7', '8', '10']\nИзменение, п. п. 10.0\na 0.0\nb2 20.0\nНовые обещания ['9']")
