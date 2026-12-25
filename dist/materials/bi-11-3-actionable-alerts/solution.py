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

# Первая отправка в 11. В 14 часов 12% ещё не закрывают случай. Сигнала в 15 не будет, восстановление наступит в 16 часов при 8%. Дежурный по заказам должен сверить отмены по складам. В 17 часов дождёмся завершения поставки, о задержке предупредим владельца данных.
