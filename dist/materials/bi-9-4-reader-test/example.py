import csv

with open("visits.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
limit = 60
for version in ["1", "2"]:
    group = [r for r in rows if r["version"] == version]
    right = [r for r in group if r["correct"] == "1"]
    alone = [r for r in right if r["helped"] == "0"]
    passed = [r for r in alone if int(r["seconds"]) <= limit]
    print("Версия", version, "Верно", len(right), "Самостоятельно", len(alone))
    print("В срок самостоятельно", len(passed), "из", len(group))
