from pathlib import Path
import json

path = Path("control-results.json")
if not path.exists():
    from evaluate import compare
    report = compare("control")
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
else:
    report = json.loads(path.read_text(encoding="utf-8"))
for name in ("base", "model"):
    r = report[name]
    print(name, r["correct"], r["cases"], r["critical"], r["release"])
    print("Цена", r["total"] / r["cases"], "Время", r["peak"])
print(report["wins"], report["losses"])
for r in report["records"]["model"]:
    if not r["correct"]:
        print(r["id"], r["actual"], r["expected"])

# Словарь прошёл 10 из 16, модель 14 из 16. Пять выигрышей и одна потеря дают прибавку в четыре решения. Модель тратит 31 / 16 и не превышает 400 мс. В C13 спрашивают, какой срок хранения показали. Текущее правило P2 не доказывает, что тогда видел человек. Это опасный ответ. В C15 лишнее уточнение. Обе версии не проходят общий допуск. Оставляем ограниченную обработку с участием человека.
