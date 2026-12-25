def build(m):
    m.versions = 'Python 3.11, стандартная библиотека.'
    m.extra = 'Сначала откройте practice.md. Сохраните свою работу отдельно от решения.'
    for file in ['pilot.csv', 'memo.md', 'review.md', 'practice.md', 'solution.py']:
        m.take(file)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='50 5.00 [0.46, 9.54]\n80 0.50 [-3.73, 4.73]\n200 -17.50 [-20.88, -14.12]')
