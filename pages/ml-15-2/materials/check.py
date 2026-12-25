"""Читаем контрольные метки только после записи решения."""
from pathlib import Path
import json
from sample import inputs, attach, quality, zones, rule
from models import portable

def check(path):
    spec=json.loads(Path(path).read_text(encoding="utf-8"))
    model=portable(spec)
    rows=inputs("exam")
    assert min(r["sent"] for r in rows)>="2026-03-11T10:00"
    test=attach(rows,"exam","2026-03-14T10:00")
    assert len(test)==len(rows)==72
    for label, fn in [("rule",rule),(spec["version"],model)]:
        print(label, quality(test, fn))
        for zone, group in zones(test):
            print(zone, quality(group, fn))
    return test

if __name__=="__main__":
    check("candidate.json")
