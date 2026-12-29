"""Prepare a private SQL seed after building site/. No user progress or lesson bodies."""
import json
import os
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SITE = Path(os.environ.get('A101_SITE') or ROOT / 'site')
DEST = ROOT / 'supabase/.temp/reminder_catalog.sql'


def catalog(html):
    match = re.search(r'window\.A101 = (\{.*?\});</script>', html)
    if not match:
        raise ValueError('Build site/personal.html before preparing the reminder catalog')
    course = json.loads(match[1])
    lessons, groups, core = {}, [], []
    paths = {}

    def slug(s):
        if not re.fullmatch('[a-z0-9-]+', s):
            raise ValueError(f'Invalid URL component: {s!r}')
        return s

    for key, p in course['lessons'].items():
        if key != p['id'] or not p['title']:
            raise ValueError(f'Invalid lesson: {key!r}')
        sections = [slug(s) for s in p['sections']]
        if sections not in groups:
            groups.append(sections)
        lessons[slug(key)] = dict(file=slug(p['file']), title=p['title'], group=groups.index(sections))
        if not p['optional']:
            core.append(key)
    if not core:
        raise ValueError('Empty core route')
    for name, path in course['paths'].items():
        stages = path['stages']
        ids = [key for stage in stages for key in stage]
        if not ids or not all(stages) or not set(ids) <= lessons.keys():
            raise ValueError(f'Invalid route: {name!r}')
        paths[slug(name)] = stages
    # JSONB object iteration does not preserve the order of lessons.
    return dict(lessons=lessons, sections=groups, paths=paths, sequence=list(lessons), core=core)


if __name__ == '__main__':
    data = catalog((SITE / 'personal.html').read_text('utf8'))
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace("'", "''")
    DEST.parent.mkdir(exist_ok=True)
    DEST.write_text(
        "insert into a101_reminders.catalog (singleton, book) values (true, '" + raw + "'::jsonb)\n"
        "on conflict (singleton) do update set book = excluded.book;\n", encoding='utf8')
    print(f"{len(data['lessons'])} lessons, {len(data['paths'])} paths, {DEST.relative_to(ROOT)}")
