import csv
with open('sunday.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))

def show(hour, cash=False, park=False):
    picked = []
    for r in rows:
        if cash and r['channel'] != 'Касса':
            continue
        if park and r['branch'] != 'Парк':
            continue
        if r['void_hour'] and int(r['void_hour']) <= hour:
            continue
        picked.append(r)
    print([r['id'] for r in picked], sum(int(r['amount']) for r in picked))

show(8)
show(8, park=True)
show(10, park=True)
show(10, cash=True, park=True)

# Переход к «Парку» даёт −2 200 ₽, новая поставка ничего не меняет, выбор кассы даёт −1 000 ₽. Илье можно ответить так. «Я открыла воскресенье, выбрала “Парк” и кассу. По файлу на десять утра у меня тоже 4 000 ₽, в исходной сводке было больше филиалов и оба канала».
