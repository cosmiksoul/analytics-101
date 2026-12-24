import json
from datetime import datetime, timedelta, timezone
from uuid import UUID

NS = "file:///training/shop"
SCHEMA = "https://openlineage.io/spec/2-0-2/OpenLineage.json#/$defs/RunEvent"
PRODUCER = "https://example.org/shop/lesson-9-3"
base = datetime(2026, 3, 12, 6, 0, tzinfo=timezone.utc)

def dataset(path):
    return {"namespace": NS, "name": path}

def events():
    for batch, (day, version) in enumerate([("08","v1"), ("09","v1"), ("08","v2")]):
        key = f"2026-03-{day}/{version}"
        edges = [("aggregate", "raw", "daily"), ("report", "daily", "dashboard")]
        if batch == 0:
            edges.append(("rewards", "daily", "bonus"))
        for step, (job, source, target) in enumerate(edges):
            serial = batch * 10 + step + 1
            for tick, kind in enumerate(["START", "COMPLETE"]):
                time = base + timedelta(minutes=serial * 2 + tick)
                yield {
                    "eventType": kind, "eventTime": time.isoformat(),
                    "producer": PRODUCER, "schemaURL": SCHEMA,
                    "run": {"runId": str(UUID(int=serial, version=4))},
                    "job": {"namespace": "shop.training", "name": job},
                    "inputs": [dataset(f"{source}/{key}")],
                    "outputs": [dataset(f"{target}/{key}")] if tick else [],
                }

if __name__ == "__main__":
    for event in events():
        print(json.dumps(event, ensure_ascii=False))
