def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['traces.csv', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect='Т8 search Найти Р8 среди результатов\nТ9 draft Сопоставить тип события с Р8\nТ10 check Проверить завершение на верном тексте')
