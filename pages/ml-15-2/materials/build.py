def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'В отдельном окружении выполните `python -m pip install -r requirements.txt`. Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['dev.csv', 'dev_labels.csv', 'sample.py', 'brief.md', 'models.py', 'check.py', 'exam.csv', 'exam_labels.csv', 'timing.csv', 'validation.csv', 'requirements.txt', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='rule 2 4\nline 12 21\ntree 8 13\nrule (72, 6.25, 3)\neast (36, 6, 1)\nwest (36, 6.5, 2)\nline-01 (72, 3.22, 3)\neast (36, 2.97, 2)\nwest (36, 3.47, 1)')
