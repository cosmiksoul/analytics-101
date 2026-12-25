import csv
with open('weeks.csv', encoding='utf-8') as f:
    weeks = list(csv.DictReader(f))
for row in weeks:
    old = int(row['paid'])
    new = old - int(row['cancelled'])
    print(row['june'], 'июня:', old, '→', new, 'поправка', new - old)
