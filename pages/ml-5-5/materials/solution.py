from search import score, grid, random
for item in [('линия',0,0), ('дерево',4,4)]:
    print(item[0], score(item)[:4])
for name, pairs in [('сетка',grid), ('случайно',random)]:
    results = [(score(('бустинг',d,m))[:4],d,m) for d,m in pairs[:3]]
    best = min(results,key=lambda row:row[0][1])
    print(name, best)
