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

# Словарь верно обработал 10 из 16 обращений, модель — 14. Она исправила пять ошибок и допустила одну новую. На 16 вопросов ушла 31 единица, в среднем чуть меньше двух на вопрос. Самый долгий ответ занял 400 мс. В C13 покупатель спрашивает, какой срок хранения ему показали при оформлении. Действующее правило P2 этого не доказывает. Такая ошибка запрещает выпуск. В C15 модель переспросила без необходимости. Ни одна версия не прошла все проверки. Оставляем ограниченную обработку с участием человека.
