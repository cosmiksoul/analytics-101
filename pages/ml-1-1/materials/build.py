def build(m):
    m.versions = 'Примеры проверены на Python 3.11. Достаточно стандартной библиотеки.'
    m.extra = 'Прочитайте practice.md. После самостоятельной попытки откройте solution.py. В конце файла есть пояснение.'
    for file in ['events.csv', 'next.csv', 'practice.md', 'solution.py']:
        m.take(file)
    m.script("example1.py", "demo1")
    m.script("example2.py", "demo2")
    m.run(["python", "solution.py"], expect='09:25 route_km parcels\n09:30 route_km parcels traffic gps_km\nПри неверном отборе: route_km parcels traffic\n40 35 False')
