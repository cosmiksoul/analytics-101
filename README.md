# Аналитика 101

Бесплатный интерактивный курс о работе с данными. В пяти модулях 281 урок.

| Модуль | Темы | Уроки |
|---|---:|---:|
| [Дата аналитика](https://cosmiksoul.github.io/analytics-101/course.html#da) | 12 | 46 |
| [Визуализация данных и BI](https://cosmiksoul.github.io/analytics-101/course.html#bi) | 12 | 47, из них 6 факультативных |
| [Дата инженерия](https://cosmiksoul.github.io/analytics-101/course.html#de) | 15 | 60, из них 10 факультативных |
| [Машинное обучение](https://cosmiksoul.github.io/analytics-101/course.html#ml) | 15 | 64, из них 19 факультативных |
| [AI-инженерия](https://cosmiksoul.github.io/analytics-101/course.html#ai) | 16 | 64, из них 10 факультативных |

Для 69 тем есть блокноты в NotebookLM. В итоговом проекте DA пока доступны вопросы для самостоятельного обсуждения с ИИ. Открыть его можно из меню «Обсудить с ИИ» или из раздела «Материалы» в уроке.

Сайт статический: страницы, главная и оглавление собираются из этой папки скриптами на Python и Node.js без сторонних библиотек, материалы для скачивания лежат в `dist/materials/` готовыми. Как выложить сайт на GitHub Pages — в `DEPLOY.md`.

Для сборки нужен Node.js в PATH. Встроенный модуль `vm` читает вопросы из тех же файлов уроков, что и браузер, включая вычисляемые варианты ответов. Ученику достаточно браузера.

## Учебные разделы

- `review.html` собирает ошибки из первых ответов. Повторения с интервалами 1, 3, 7 и 30 дней записываются отдельно в `a101-repeats`.
- `paths.html` строит семь маршрутов из `tools/learning_paths.py`. Параметр `?path=` задаёт порядок переходов в уроке. Выбор ученика хранится в `a101-path` и `a101-path-starts`.
- `practice.html` объединяет задания из `practice.md` и `engine/da-practice.tsv`. Время и сложность оцениваются отдельно от времени чтения. Ключ `a101-practice` хранит идентификаторы выполненных заданий.

Проверка после полной сборки — `node tools/test_learning.cjs` с установленным Playwright и Chromium.

## Что где

| папка / файл | что это |
|---|---|
| `build.py` | сборка страниц: `pages/<id>/` → `dist/standalone/<файл>.html` (и `dist/artifact/` — версия для артефакта claude.ai) |
| `engine/` | движок страниц: `shell.html` (шапка, боковина), `engine.js` (сцена, вопросы, подсказки к терминам, сноски, меню «Обсудить с ИИ», материалы), `base.css`, `extra.css`; для главной и оглавления — `site.css`, `site.js` |
| `engine/course.json` | структура курса: модули, темы, страницы, описания тем, лид главной. Генерирует `tools/make_course.py` |
| `engine/notebooks.json` | ссылки на 69 блокнотов в NotebookLM (11 в DA, 12 в BI, по 15 в DE и ML, 16 в AI). Для темы без ссылки в меню появится пометка «скоро» |
| `pages/<id>/` | одна страница: `meta.json`, `article.html` (текст), `page.js` (сцена, интерактивы, код, вопросы, глоссарий, список материалов), `page.css`; `materials/` и `data/` — исходники материалов страницы |
| `data/<набор>/` | общие наборы данных тем 03–11: генераторы, файлы, README для читателя |
| `dist/materials/` | собранные материалы: папка и архив на страницу, общие наборы `data/<набор>/` и `data-<набор>.zip`, `index.json` — карта для сборки страниц |
| `tools/` | `build_site.py` (сайт в `site/`), `check_site.py` (ссылки и материалы), `make_course.py`, `build_materials.py` и `matlib.py` (материалы страниц), `build_shared_data.py` (общие наборы), `export_md.js` (страница в Markdown), `qa.js` и `shot.js` (проверки в браузере), `lint_ru.py` |
| `ENGINE.md` | правила для тех, кто делает страницы: порядок разделов, разметка, уроки пачек, список материалов |
| `DEPLOY.md` | сборка и публикация на GitHub Pages |

## Сборка

```bash
python3 build.py --all            # 278 страниц → dist/standalone/
python3 tools/build_site.py       # site/: главная, оглавление, 404, страницы, materials/
python3 tools/check_site.py       # внутренние ссылки, якоря, файлы материалов
python3 tools/test_ai_notebooks.py  # ссылки на помощников во всех уроках AI
python3 tools/test_ai_materials.py  # примеры, решения и итоговый проект AI
python3 tools/test_bi_notebooks.py  # ссылки на помощников во всех уроках BI
python3 tools/test_ml_notebooks.py  # ссылки на помощников во всех уроках ML
python3 -m http.server -d site 8000   # просмотр: http://localhost:8000/
```

Нужен Python 3.13. Для проверок в браузере (`tools/qa.js`, `tools/shot.js`, `tools/export_md.js`) — Node.js и Playwright. Материалы пересобираются отдельно и долго: нужны PostgreSQL 16, Jupyter и библиотеки тех версий, на которых запускался код страниц (Python 3.13, pandas 3.0, NumPy 2.5, DuckDB 2.0); подробности — в `tools/build_materials.py` и `ENGINE.md`.

Ссылки на материалы в страницах относительные (`materials/…`): они работают на сайте и в собранной папке `site/`, а у страниц, открытых прямо из `dist/standalone/`, не находятся.
