import csv
import json
from pathlib import Path

plan = json.loads(Path("package-map.json").read_text(encoding="utf-8"))
with Path(plan["input"]).open(newline="", encoding="utf-8") as f:
    source = list(csv.DictReader(f))

def simulate(rows, route):
    stage, rejects = [], []
    completed = True
    for row in rows:
        text = row["amount_text"]
        if not (text.isascii() and text.isdigit() and int(text) <= 2147483647):
            if route == "Fail Component":
                completed = False
                break
            if route == "Redirect Row":
                rejects.append((row["line"], row["id"], text))
            continue
        stage.append((int(row["id"]), int(text)))

    expected = plan["control"]
    total = sum(amount for _, amount in stage)
    eligible = (completed and not rejects
                and len(rows) == len(stage) == expected["rows"]
                and len({key for key, _ in stage}) == len(stage)
                and total == expected["total"])
    print(route, "завершён:", completed, "принято:", len(stage), "отклонено:", len(rejects),
          "сумма:", total, "публикация:", eligible)
    return eligible, rejects

allowed, errors = simulate(source, plan["error_route"])
assert not allowed and errors == [("3", "1068", "446O")]
assert not simulate(source, "Fail Component")[0]
assert not simulate(source, "discard")[0]

# Для новой попытки поставщик подтвердил сумму документом.
corrected = [dict(row) for row in source]
corrected[2]["amount_text"] = "4460"
assert simulate(corrected, "Redirect Row")[0]
