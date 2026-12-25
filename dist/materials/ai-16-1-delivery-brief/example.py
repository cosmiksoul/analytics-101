from evaluate import measure

summary, results = measure("dev", "base")
print(summary)
for row in results:
    if not row["correct"]:
        print(row["id"], row["actual"], row["expected"])
