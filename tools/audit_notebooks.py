"""Локальная сверка ссылок и исходников NotebookLM, без обращения к Google.

python tools/audit_notebooks.py                         # незакоммиченные правки
python tools/audit_notebooks.py --site                  # после сборки всех уроков
python tools/audit_notebooks.py --since-ref 262f10a     # включая правки после релиза
python tools/audit_notebooks.py --since-ref a434b23 --module ml

Выбирайте версию материалов, с которой редактор уже сверял конкретный модуль.
Дата добавления ссылки не отражает последующую ручную замену источников.
Код выхода 1 означает ошибку покрытия, 2 — ошибку запуска. Список изменений
сам по себе не означает, что требуется обновление блокнотов.
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK = re.compile(r'https://notebook\.google\.com/notebook/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}')
PROJECT_TITLES = {'da-12': 'Аналитика 101 · Итоговый проект DA — практикум с ментором'}


def git(*args):
    result = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, encoding='utf8')
    if result.returncode:
        raise ValueError(result.stderr.strip() or 'Ошибка Git')
    return result.stdout


def unique_keys(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError(f'Повтор ключа в JSON: {key}')
        result[key] = value
    return result


def topics(course):
    result = {}
    seen = set()
    for block in course['blocks']:
        if not block.get('ready'):
            continue
        for topic in block['topics']:
            lessons = [p['id'] for p in topic['pages'] if p.get('file')]
            if not lessons:
                continue
            key = f'{block["key"]}-{topic["n"]}'
            if key in result or len(set(lessons) - seen) != len(lessons):
                raise ValueError(f'{key}: повтор темы или урока в программе')
            seen.update(lessons)
            result[key] = (topic['name'], lessons)
    return result


def check_registry(current, registry):
    errors = []
    owners = defaultdict(list)
    for key, (name, _) in current.items():
        item = registry.get(key)
        if not isinstance(item, dict):
            errors.append(f'{key}: нет записи в engine/notebooks.json')
            continue
        title, url = item.get('title'), item.get('url')
        if key in PROJECT_TITLES:
            if title != PROJECT_TITLES[key]:
                errors.append(f'{key}: проверьте название блокнота итогового проекта')
        elif not isinstance(title, str) or name not in title or f' · {key.split("-")[1]} ' not in title:
            errors.append(f'{key}: проверьте название и номер темы «{name}»')
        if not isinstance(url, str) or not NOTEBOOK.fullmatch(url):
            errors.append(f'{key}: отсутствует или некорректен URL')
        else:
            owners[url].append(key)
    for key in sorted(registry.keys() - current.keys()):
        if not key.startswith('_'):
            errors.append(f'{key}: запись без опубликованной темы')
    covered = set()
    for keys in owners.values():
        if len(keys) > 1:
            errors.append(f'{", ".join(keys)}: одинаковый URL')
        else:
            covered.update(keys)
    return covered, errors


def check_site(course, registry):
    if __package__:
        from .test_ml_notebooks import check_page
    else:
        from test_ml_notebooks import check_page
    count = 0
    for block in course['blocks']:
        if not block.get('ready'):
            continue
        for topic in block['topics']:
            for page in topic['pages']:
                if page.get('file'):
                    filename = page['file'] + '.html'
                    url = registry[f'{block["key"]}-{topic["n"]}']['url']
                    check_page((ROOT / 'site' / filename).read_text('utf8'), filename, url)
                    count += 1
    return count


def changes(base):
    # git diff <commit> охватывает индекс и рабочие файлы. Новые файлы учитываем отдельно.
    diff = ('diff', '--name-only', '-z', '--no-renames', '--no-ext-diff')
    local = set(git(*diff, 'HEAD', '--', 'pages/').split('\0'))
    paths = set(git(*diff, base, '--', 'pages/').split('\0'))
    untracked = set(git('ls-files', '-oz', '--exclude-standard', '--', 'pages/').split('\0'))
    local.update(untracked)
    paths.update(untracked)
    # page.js содержит и графику, и текст. Выделяем явные изменения вопросов.
    questions = set(git(*diff, '-G', r'\b(opts|why|questions|q[0-9]+)\b', base, '--',
                        'pages/*/page.js').split('\0'))
    by_lesson = defaultdict(set)
    for path in paths:
        if not path or path.endswith('.css'):
            continue
        lesson, _, file = path.removeprefix('pages/').partition('/')
        if file in ('article.html', 'meta.json'):
            by_lesson[lesson].add('текст')
        elif file.startswith(('materials/', 'data/')):
            by_lesson[lesson].add('материалы')
        elif file == 'page.js':
            by_lesson[lesson].add('вопросы' if path in questions else 'JS')
        else:
            continue
        if path in local:
            by_lesson[lesson].add('локально')
    return by_lesson


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--since-ref', default='HEAD', help='версия Git для сравнения с рабочими файлами')
    parser.add_argument('--module', type=str.lower, help='ограничить карту изменений модулем, например bi')
    parser.add_argument('--site', action='store_true', help='проверить ссылки в меню и материалах всех уроков')
    args = parser.parse_args()
    try:
        base = git('rev-parse', '--verify', '--end-of-options', args.since_ref + '^{commit}').strip()
        course = json.loads((ROOT / 'engine/course.json').read_text('utf8'))
        current = topics(course)
        old = topics(json.loads(git('show', base + ':engine/course.json')))
        registry = json.loads((ROOT / 'engine/notebooks.json').read_text('utf8'), object_pairs_hook=unique_keys)
        covered, errors = check_registry(current, registry)
        if args.site and not errors:
            count = check_site(course, registry)
            print(f'Проверены ссылки в меню и материалах. Уроков {count}, ссылок {2 * count}.')
        changes_by_id = changes(base)
    except (ValueError, KeyError, OSError) as exc:
        parser.error(str(exc))

    modules = sorted({key.split('-')[0] for key in current})
    if args.module and args.module not in modules:
        parser.error('Доступные модули: ' + ', '.join(modules))
    valid = sum(len(current[key][1]) for key in covered)
    total = sum(len(lessons) for _, lessons in current.values())
    print(f'Уникальные URL по реестру: {len(covered)}/{len(current)} тем, {valid}/{total} уроков.')
    for error in errors:
        print('! ' + error)
    print(f'Изменения от {base[:8]} до рабочей копии. JS может касаться только интерфейса.')
    print('Доступ, источники и ответы в Google не проверялись.')
    for module in modules:
        if args.module and args.module != module:
            continue
        keys = [k for k in current if k.startswith(module + '-')]
        rows = []
        changed = 0
        for key in keys:
            groups = defaultdict(list)
            for lesson in current[key][1]:
                labels = changes_by_id.get(lesson)
                if labels:
                    groups['+'.join(sorted(labels))].append(lesson.rsplit('-', 1)[-1])
                    changed += 1
            parts = [f'{label} {",".join(nums)}' for label, nums in groups.items()]
            if current[key] != old.get(key):
                parts.append('название или состав темы')
            if parts:
                rows.append(f'  {key}  ' + ' | '.join(parts))
        print(f'{module.upper()}  URL {len(covered.intersection(keys))}/{len(keys)}, '
              f'тем для сверки {len(rows)}, уроков с правками {changed}')
        for row in rows:
            print(row)
    return int(bool(errors))


if __name__ == '__main__':
    raise SystemExit(main())
