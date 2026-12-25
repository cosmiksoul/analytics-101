import csv

for name in ["north.csv", "south.csv", "network.csv"]:
    with open(name, encoding="utf-8") as file:
        reader = csv.DictReader(file)
        rows = [r for r in reader if r["day"] == "15"]
        print(name, reader.fieldnames, sum(int(r["amount"]) for r in rows))
        print([(r.get("order", "Итог"), r["point"], r["amount"]) for r in rows])

# Север получает 1 200 ₽ и № 203, 205. Юг получает 800 ₽ и № 204, 206. Обоим заведующим в деталях и файле доступны номер, день, точка и сумма своего заказа. Директору доступны 2 000 ₽ и две строки «день, точка, сумма» на 1 200 и 800 ₽. Перехода к номерам у него нет. Сброс магазина при сохранении 15 июня вернёт каждой роли только её разрешённый набор.
