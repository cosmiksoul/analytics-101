from evaluate import compare

report = compare("dev")
for key in ["base", "model"]:
    row = report[key]
    print(key, row["correct"], row["total"], row["peak"])
print("Выигрыши", report["wins"])
print("Потери", report["losses"])
