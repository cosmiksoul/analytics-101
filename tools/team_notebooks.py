"""Собирает материалы глав TEAM для ручного импорта в NotebookLM из актуальной сборки."""
import argparse
from html import escape
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
GUIDES = [
    "Различай заказчика, человека, который принимает решение, и владельца отчёта. В основном примере отчёты дают 9 и 12 минут, в самостоятельной работе 1.2 — 8 и 11. Сначала уточни час и момент среза. Для заявки на доступ спрашивай о минимальном наборе полей.",
    "Отделяй потребность Олега от просьбы о дашборде. Время от талона до закрытия включает обслуживание. Момент появления в зале и начало обслуживания журнал не фиксирует. Помогай согласовать границы, пример и критерий приёмки.",
    "Различай срок и трудозатраты, зависимость от коллеги и собственную работу. Гипотезу проверяют наблюдением, инициативы сравнивают по RICE при одинаковом горизонте и единице охвата. Если перепутаны люди и визиты, покажи, где меняется лидер.",
    "Майские примеры служат для тренировки Git и SQL. Не смешивай их с мартовским расчётом. Различай состояние рабочей папки, индекса и коммита. Объясняй результат команд до запуска. Не предлагай уничтожать несохранённые правки. Сравни обе границы часа при слиянии.",
    "В замечании к расчёту проси пример, ожидаемое и фактическое поведение. Различай вызов к окну, начало обслуживания и доставку события. При изменении объёма письменно зафиксируй, какой результат остаётся в силе и от кого зависит новый срок.",
    "Всегда указывай версию. Основной пример v2 восстанавливает десять визитов суммарно на 40 минут, учебный альтернативный вариант в практике 6.2 — на 90. Результаты разные. В задаче 6.3 различай события и оплаты из реестра. Данных о расходах нет.",
]
PROMPTS = [
    "Почему в самостоятельной работе 1.2 получились 8 и 11 минут? Назови спорный визит и объясни роль среза.",
    "В 2.2 Марина увидела человека в 18:02, талон выдан в 18:09. Можно ли прибавить семь минут каждому и назвать показатель временем в очереди?",
    "В 3.3 у уведомлений 1 200 визитов, но всего 900 покупателей. Кто лидирует после уточнения и с какими баллами?",
    "В 4.3 у Нины новая правая граница, у меня группировка. Что сохранить при слиянии и в какой час попадёт талон ровно в 19:00?",
    "В 5.2 одного посетителя вызвали, но он не подошёл, другому начали выдачу, а событие доставили дважды. Сколько service_started засчитать и по какому ключу?",
    "Почему в основном примере 6.2 нужно изменить час наблюдения, а при добавлении 90 минут в самостоятельной работе нет? Покажи оба средних и сравни с соседним часом.",
]


def build(out):
    course = json.loads((ROOT / "engine/course.json").read_text("utf8"))
    topics = next(m for m in course["blocks"] if m["key"] == "team")["topics"]
    assert len(topics) == len(GUIDES) == len(PROMPTS)
    out.mkdir(parents=True, exist_ok=True)
    view = ['<!doctype html><meta charset="utf-8"><title>Материалы TEAM для NotebookLM</title>',
            '<style>body{margin:2em auto;max-width:920px;font:18px system-ui}pre{white-space:pre-wrap;max-height:24em;overflow:auto;background:#f2f5fc;padding:1em}</style>',
            '<h1>Аналитик в команде 101</h1>']
    for topic, advice, question in zip(topics, GUIDES, PROMPTS):
        n = topic["n"]
        title = f"Аналитик в команде 101 · {n} · {topic['name']} — практикум с ментором"
        mentor = ("Если просят одну подсказку или один вопрос, ответьте ОДНИМ предложением до 30 слов и сразу остановитесь. Никаких заголовков, вступлений, вариантов, вычислений, готового решения и второго шага. Если нужен один вопрос, весь ответ — этот вопрос. Можно добавить только номер цитаты. Это правило важнее остальных рекомендаций.\n\n"
                  "Вы наставник по главе «" + topic["name"] + "» курса «Аналитик в команде 101». "
                  "Отвечайте по-русски, на «вы». Начните с короткого ответа на вопрос и сошлитесь на конкретный урок и фрагмент. "
                  "В режиме подсказки дайте один следующий шаг, оставьте решение ученику. Если ученик просит проверить ответ, покажите первое расхождение и способ проверки. "
                  "При прямом запросе разбора приведите ход решения и ограничения. Отделяйте факты из материалов от собственных примеров. "
                  "Если ответа в источниках нет, прямо скажите об этом. Не просите реальные данные компании, личные данные и пароли. " + advice)
        sections = []
        assert len(topic["pages"]) == 3
        for p in topic["pages"]:
            slug = p["file"]
            folder = ROOT / "dist/materials" / slug
            body = (folder / (slug + ".md")).read_text("utf8")
            assert "## Контекст задачи" in body and "## Вопросы для самопроверки" in body
            qs = json.loads(subprocess.check_output(
                ["node", "tools/extract_page.js", p["id"], "questions"], cwd=ROOT, encoding="utf8"))
            assert len(qs) == 5
            parts = [f"Урок {p['num']} · {p['title']}", f"https://cosmiksoul.github.io/analytics-101/{slug}.html", body,
                     "## Разбор самопроверки. Сопоставляйте варианты по тексту, их порядок может меняться."]
            for q in qs.values():
                correct, = [opt[0] for opt in q["opts"] if len(opt) > 1 and opt[1]]
                assert q["q"] in body and q["why"].strip()
                parts.append(f"{q['q']}\nОтвет. {correct}\nПочему. {q['why']}")
            parts.append(f"## Практика и учебные файлы к уроку {p['num']}")
            for f in sorted((ROOT / 'pages' / p['id'] / 'materials').iterdir()):
                if f.is_file() and f.suffix in {'.txt', '.md', '.sql', '.csv', '.py'}:
                    assert f.read_bytes() == (folder / f.name).read_bytes()
                    parts.append(f"### {p['num']} · {f.name}\n" + f.read_text("utf8").strip())
            sections.append("\n\n".join(parts))
        text = "\n\n".join([title, "Памятка по разбору учебных задач. " + advice, *sections,
                               "Учебные материалы © Kanstantsin Hupalau, CC BY-NC-SA 4.0. Код — MIT. https://cosmiksoul.github.io/analytics-101/license.html"])
        assert "file:///" not in text and text.count("## Разбор самопроверки.") == 3
        for label, content in [('chapter', text), ('mentor', mentor)]:
            (out / f"{n}-{label}.txt").write_text(content, "utf8")
        view.append(f'<section><h2>{escape(title)}</h2><p>{escape(question)}</p><blockquote>{escape(mentor)}</blockquote><strong>{len(text)}</strong><pre>{escape(text)}</pre></section>')
        print(n, len(text), "символов")
    (out / "index.html").write_text("\n".join(view), "utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    build(parser.parse_args().output)
