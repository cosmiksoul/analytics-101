import csv

with open("stores.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def amount(row):
    return int(row["sales_k"])

top = sorted(rows, key=amount, reverse=True)[:3]
print("Первые три", [r["store"] for r in top])
for area in dict.fromkeys(r["area"] for r in rows):
    local = [r for r in rows if r["area"] == area]
    print(area, [r["store"] for r in sorted(local, key=amount)])

# Сверху общего списка идут «Река», «Маяк», «Липа». Обе строки с 80 тысячами остались в исходном порядке. В районном списке первыми идут «Маяк» и «Река», затем «Парк» и «Липа», в конце «Пруд» и «Порт».
