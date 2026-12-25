import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
point = "Север"
row = next(r for r in rows if r["store"] == point)
fact, plan = int(row["fact"]), int(row["plan"])
share = f"{100 * fact / plan:.1f}".replace(".", ",").removesuffix(",0")
wide = [point, "20 мая", f"{fact} тыс. ₽", f"{share}% плана"]
narrow = [point, "20 мая", str(fact), share]
missing = [item for item in wide if item not in narrow]
print("Широкий", *wide)
print("Узкий", *narrow)
print("Потеряно", missing)
