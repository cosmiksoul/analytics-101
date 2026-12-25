def build(m):
    m.versions = 'Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Начните с practice.md. Примеры не отправляют запросы в сеть.'
    for f in ['claims.json', 'bundle.json', 'practice.md', 'solution.py']:
        m.take(f)
    m.script('example.py', 'demo')
    m.run(['python', 'solution.py'], expect="Заявка принята в 15:20 — опора ['K']\nПеренос бесплатный — нет ['R']\nРейсы с 18:00 до 21:00 — опора ['V']\nВечер подтверждён — опора ['D']")
