import csv

def load(name):
    with open(name, encoding='utf-8') as f:
        return {r['code']: int(r['amount']) for r in csv.DictReader(f)}

old, new = load('old.csv'), load('new.csv')
print('Итоги:', sum(old.values()), sum(new.values()))
for k in sorted(old.keys() | new.keys()):
    if old.get(k) != new.get(k):
        print(k, old.get(k), '→', new.get(k))

# В каждом файле 50 000 ₽. В пробной выгрузке у магазина 02 не хватает 1 000 ₽, у магазина 03 столько же лишних. Отдел закупок пока не может принять файл. Оставим старую рассылку включённой. Автор нового отчёта проверит, к каким филиалам отнесены заказы. После исправления Ирина заново сверит суммы по каждому магазину. Перед отключением «Квартала» автор отчёта «Премия» должен отдельно подтвердить обе еженедельные загрузки.
