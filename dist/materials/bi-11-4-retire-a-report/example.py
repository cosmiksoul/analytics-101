import csv
with open('reports.csv', encoding='utf-8') as f:
    for row in csv.DictReader(f):
        if int(row['views']) == 0:
            links = int(row['mail']) + int(row['reads'])
            print(row['name'], 'известных связей:', links)
