"""Проверка опубликованного каталога и локального комплекта для ИИ-агентов."""
import json
import os
from pathlib import Path
import re
from zipfile import ZipFile

from learning_paths import compile_paths

ROOT = Path(__file__).resolve().parents[1]
SITE = Path(os.environ.get('A101_SITE', ROOT / 'site'))
AGENTS = SITE / 'agents'
BASE = 'https://cosmiksoul.github.io/analytics-101/'


def public_fields(row):
    private = {'correct', 'correct_answer', 'answer_key', 'answers', 'solution', 'opts',
               'notes', 'bookmarks', 'progress', 'token', 'session'}
    assert not private.intersection(row), private.intersection(row)
    return row


def questions(text):
    block = text.split('\n## Вопросы для самопроверки\n', 1)[1].split('\n## Глоссарий\n', 1)[0]
    return block.strip().replace(r'\[\[', '[[').replace(r'\%\%', '%%')


def main():
    course = json.loads((ROOT / 'engine/course.json').read_text('utf8'))
    links = json.loads((ROOT / 'engine/lesson-links.json').read_text('utf8'))
    pages = {p['id']: (b['key'], p) for b in course['blocks'] for t in b['topics']
             for p in t['pages'] if p.get('file')}
    modules = {mod for mod, _ in pages.values()}
    routes, _ = compile_paths(course)
    assert BASE + 'agents/index.json' in (SITE / 'llms.txt').read_text('utf8')
    assert (AGENTS / 'AGENTS.md').read_text('utf8').strip()
    index = json.loads((AGENTS / 'index.json').read_text('utf8'), object_hook=public_fields)
    assert index['schema_version'] == 1
    for key, expected in [('modules', modules), ('routes', routes), ('lessons', pages)]:
        ids = [row['id'] for row in index[key]]
        assert len(set(ids)) == len(ids) and set(ids) == set(expected), key

    files = {'AGENTS.md', 'index.json'}
    for mod in index['modules']:
        path = f'modules/{mod["id"]}.md'
        assert mod['path'] == path and mod['title'] in (AGENTS / path).read_text('utf8'), path
        files.add(path)
    for route in index['routes']:
        path = f'routes/{route["id"]}.md'
        assert route['path'] == path
        plan = (AGENTS / path).read_text('utf8')
        assert re.findall(r'\(\.\./lessons/([\w-]+)\.md\)', plan) == [
            pid for stage in route['stages'] for pid in stage['ids']]
        files.add(path)
        source = routes[route['id']]
        assert route['title'] == source['title']
        assert route['stages'] == [dict(title=s['title'], ids=s['ids']) for s in source['stages']], route['id']
    for row in index['lessons']:
        pid = row['id']
        mod, p = pages[pid]
        path = f'lessons/{pid}.md'
        files.add(path)
        assert (row['module'], row['title'], row['minutes']) == (mod, p['title'], p['minutes']), pid
        assert row['path'] == path and row['markdown_url'] == BASE + 'agents/' + path, pid
        assert row['page_url'] == BASE + p['file'] + '.html', pid
        assert row['practice']['url'] == BASE + 'practice.html#' + pid, pid
        assert isinstance(row['terms'], list) and row['terms'], pid
        for key in ('before', 'after'):
            assert row[key] == links[pid][key] and set(row[key]) <= pages.keys(), (pid, key)
        text = (AGENTS / path).read_text('utf8')
        sections = json.loads(text.split('\nsections: ', 1)[1].splitlines()[0])
        assert sections and all('\n## ' + title + '\n' in text for title in sections.values()), pid
        assert '# ' + p['title'] in text.splitlines() and '\n## Источники\n' in text, pid
        source = ROOT / 'dist/materials' / p['file'] / (p['file'] + '.md')
        assert questions(text) == questions(source.read_text('utf8')), pid
        assert '## Ответы' not in text and 'Мой ответ:' not in text, pid
        if pid == 'da-3-2':
            assert '```sql' in text, pid
            assert sections['code'] == 'Запросы к учебной базе'

    with ZipFile(AGENTS / 'analytics-101-agents.zip') as z:
        assert sorted(z.namelist()) == sorted(files), files ^ set(z.namelist())
        for path in files:
            assert z.read(path) == (AGENTS / path).read_bytes(), path
            if path.endswith('.md'):
                for target in re.findall(r'\]\(([^)\s]+\.md)\)', z.read(path).decode()):
                    if '://' not in target:
                        assert (AGENTS / path).parent.joinpath(target).resolve().relative_to(AGENTS.resolve()).as_posix() in files, (path, target)
    print(f'Агенты · уроков {len(pages)}, модулей {len(modules)}, маршрутов {len(routes)}, файлов {len(files)}')


if __name__ == '__main__':
    main()
