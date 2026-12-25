import csv
with open('hours.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))

opened = False
for r in rows:
    n = int(r['orders'])
    if r['closed'] != '1' or n < 10:
        continue
    share = 100 * int(r['cancelled']) / n
    if share < 10 and opened:
        print('Снова готов к отправке в', r['hour'])
        opened = False
    if share >= 15 and not opened:
        print('Сигнал в', r['hour'])
        opened = True

# Первое письмо придёт в 11 часов. В 14 часов доля снизится до 12%. Это всё ещё выше порога восстановления, поэтому в 15 часов второго письма не будет. Отчёт снова сможет отправлять сообщения в 16 часов, когда доля упадёт до 8%. По первому сигналу дежурный проверит, на какие склады приходятся отмены. В 17 часов данные ещё неполны. Сообщим о задержке тому, кто отвечает за файл, и дождёмся окончания загрузки.
