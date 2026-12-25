import csv
with open('shift.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
x = [[float(r['km'])] for r in rows]
y = [int(r['minutes']) for r in rows]
from statistics import mean
def score(group):
    return sum((v - mean(group))**2 for v in group)
for m in [1, 4]:
    choices = [(score(y[:i])+score(y[i:]), i) for i in range(m,len(y)-m+1)]
    print([((x[i-1][0] + x[i][0])/2, round(cost,1)) for cost,i in choices])
    if not choices:
        print(mean(y))
    else:
        _, i = min(choices)
        print(mean(y[:i] if 3.51 <= (x[i-1][0]+x[i][0])/2 else y[i:]))
