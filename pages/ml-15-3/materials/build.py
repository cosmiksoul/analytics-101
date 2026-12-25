def build(m):
    m.versions = 'Примеры проверены на Python 3.11.'
    m.extra = 'Сначала прочитайте practice.md. После своей попытки запустите `python solution.py` и сравните с answer.md.'
    for name in ['line-01.json', 'rollout.csv', 'rollout_labels.csv', 'sample.py', 'show.py', 'brief.md', 'practice.md', 'solution.py', 'answer.md']:
        m.take(name)
    m.script("example.py", "demo")
    m.run(["python", "solution.py"], expect='median 29\nline-01 44\nrule-01 38\nline-01 44\neast (24, 24, 3.96, 1)\nport (24, 24, 15.29, 10)\nwest (24, 24, 3.33, 0)\neast (24, 24, 3.46, 1)\nport (24, 24, 15.88, 11)\nwest (24, 24, 2.54, 0)\neast (24, 24, 6.46, 0)\nport (24, 24, 15.29, 10)\nwest (24, 24, 7.92, 2)')
