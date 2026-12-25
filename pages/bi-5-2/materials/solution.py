import csv
with open("targets.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        actual = int(row["actual"])
        target = int(row["plan"])
        print(row["store"], f"{actual/1000:.1f} тыс. ₽")
        for limit in (target, target - 200):
            print(f"План {limit} ₽, разница {actual-limit:+} ₽",
                  "премия" if actual >= limit else "без премии")

# «Север» — 1 249,8 тыс. ₽, отклонение −200 ₽. «Юг» — 1 250,1 тыс. ₽, отклонение +100 ₽. При новом плане 1 249 800 ₽ оба магазина получают премию. «Север» достигает границы, «Юг» превышает её на 300 ₽.
