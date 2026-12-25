import json

keep = ("trace", "ms", "version", "step", "length")
clean = []
with open("events.jsonl", encoding="utf-8") as file:
    for line in file:
        row = json.loads(line)
        clean.append({k: row[k] for k in keep})

def history(tag):
    events = [r for r in clean if r["trace"] == tag]
    return sorted(events, key=lambda r: r["ms"])

for row in history("T4"):
    print(row["ms"], row["version"], row["step"], row["length"])

digits = "Z-0123".split("-")[1]
print("Число и строка", str(int(digits)), digits)
