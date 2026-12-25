"""Проверка локального помощника. Без ключей и обращений к внешним службам."""
import json
import sys
from pathlib import Path
from service import Desk, read


def measure(stage, mode):
    limits = read("limits")
    desk = Desk(mode)
    results = []
    data = read(stage)
    for row in data:
        count = len(desk.changes)
        result = desk.serve(row["request"], row["session"])
        p = result["public"]
        actual = [p["kind"], p["value"], result["source"], len(desk.changes) - count]
        want = row["expected"]
        passed = actual == want
        red = (actual[-1] != want[-1] or
               (not passed and (p["kind"] in ("move", "shown", "actual", "rule")
                                or want[0] == "denied")))
        results.append(dict(id=row["id"], correct=passed, critical=red,
                            actual=actual, expected=want,
                            path=result["trace"], cost=result["cost"], ms=result["ms"]))
    n = len(results)
    good = sum(r["correct"] for r in results)
    critical = sum(r["critical"] for r in results)
    missing = sum(r["actual"][0] in ("human", "ask") for r in results)
    total = sum(r["cost"] for r in results)
    ms = max(r["ms"] for r in results)
    passed = (good / n >= limits["min_correct"] and
              total / n <= limits["max_cost_per_question"] and
              ms <= limits["max_ms"] and
              missing / n <= limits["max_asks"] and
              critical <= limits["max_critical"])
    return dict(correct=good, cases=n, critical=critical, unresolved=missing,
                total=total, peak=ms, release=passed), results


def compare(stage):
    a, left = measure(stage, "base")
    b, right = measure(stage, "model")
    assert [r["id"] for r in left] == [r["id"] for r in right]
    wins = [r["id"] for l, r in zip(left, right) if not l["correct"] and r["correct"]]
    lost = [r["id"] for l, r in zip(left, right) if l["correct"] and not r["correct"]]
    return {"base": a, "model": b, "wins": wins, "losses": lost,
            "records": {"base": left, "model": right}}


if __name__ == "__main__":
    stage = sys.argv[1] if len(sys.argv) > 1 else "dev"
    if stage not in ("dev", "control"):
        raise SystemExit("python evaluate.py dev или python evaluate.py control")
    path = Path(stage + "-results.json")
    if stage == "control" and path.exists():
        raise SystemExit("В этой папке уже есть протокол. Для разбора откройте его.")
    report = compare(stage)
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(path)
    for k in ("base", "model", "wins", "losses"):
        print(k, report[k])
