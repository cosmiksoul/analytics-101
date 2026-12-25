def build(m):
    m.versions = 'Python 3.11, стандартная библиотека.'
    m.extra = 'Сначала откройте practice.md. Сохраните свою работу отдельно от решения.'
    for file in ['events.csv', 'visitors.csv', 'ledger.sql', 'practice.md', 'solution.py']:
        m.take(file)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='Заказов 330 Выручка 500000')
