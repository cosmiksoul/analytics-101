def build(m):
    m.versions = 'Python 3.11, стандартная библиотека.'
    m.extra = 'Сначала откройте practice.md. Сохраните свою работу отдельно от решения.'
    for file in ['orders.csv', 'visitors.csv', 'memo.md', 'review.md', 'practice.md', 'solution.py']:
        m.take(file)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='280000 160000 220000 Шаги -120000 60000\n280000 360000 220000 Шаги 80000 -140000')
