"""Add independent hosted features. Standalone/offline HTML stays self-contained."""
import json
import os
from pathlib import Path
import re
from tools.badges import award_helpers

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / 'engine' / 'sync'
DEFAULT = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-sync'


def endpoint():
    url = os.environ.get('A101_SYNC_URL', DEFAULT)
    if url and not re.fullmatch(r'https://[a-z0-9]+\.supabase\.co/functions/v1/course-sync|http://127\.0\.0\.1:\d+/[\w/-]+', url):
        raise ValueError('Некорректный адрес A101_SYNC_URL')
    return url


def prepare(site, course, paths, labs):
    url = endpoint()
    if not url:
        return lambda name, text: text
    config = dict(url=url, paths=paths, labs=labs,
                  files={p['id']: p['file'] for b in course['blocks'] for t in b['topics']
                         for p in t['pages'] if p.get('file')})
    bundle = award_helpers() + '\n' + '\n'.join((ENGINE / name).read_text('utf8') for name in ['model.js', 'account.js', 'profile.js', 'client.js'])
    end = 'startCourseSync(' + json.dumps(config, separators=(',', ':')) + ');\n})();\n'
    (site / 'course-sync.js').write_text("(()=>{\n'use strict';\n" + bundle + end, 'utf8')
    css = (ENGINE / 'account.css').read_text('utf8')
    reminders = url.rsplit('/', 1)[0] + '/student-reminders'
    access = url.rsplit('/', 1)[0] + '/student-access'
    for asset in ('reminders.js', 'reminders.css', 'telegram-transfer.js', 'telegram-transfer.css'):
        (site / asset).write_bytes((ENGINE / asset).read_bytes())
    lessons = {slug + '.html': pid for pid, slug in config['files'].items()}
    for asset in ('stats.js', 'stats.css'):
        (site / asset).write_bytes((ENGINE.parent / asset).read_bytes())

    def decorate(name, html):
        if name in ('404.html', 'license.html', 'survey.html') or not name.endswith('.html'):
            return html
        scripts = ''
        if name == 'personal.html':
            # No visit tracking in the cabinet. Only a successful signup can count.
            scripts = '<script src="stats.js" defer data-stats="signup"></script>\n'
        else:
            lesson = lessons.get(name, '')
            screen = 'settings' if name == 'privacy.html' else (
                'ask' if lesson or name in ('index.html', 'course.html') else 'public')
            if screen != 'public':
                html = html.replace('</head>', '<link rel="stylesheet" href="stats.css">\n</head>', 1)
            scripts = (f'<script src="stats.js" defer data-stats="{screen}" '
                       f'data-stats-lesson="{lesson}"></script>\n')
        if name not in ('privacy.html', 'curators.html', 'notebooks.html', 'start.html'):
            scripts += '<script src="course-sync.js" defer></script>\n'
        if name == 'index.html':
            scripts += f'<script src="telegram-transfer.js" defer data-endpoint="{access}"></script>\n'
            html = html.replace('</head>', '<link rel="stylesheet" href="telegram-transfer.css">\n</head>', 1)
        if name == 'personal.html':
            scripts += f'<script src="reminders.js" defer data-endpoint="{reminders}"></script>\n'
            html = html.replace('</head>', '<style>\n' + css + '\n</style>\n'
                                '<link rel="stylesheet" href="reminders.css">\n</head>', 1)
        start, sep, after = html.rpartition('</body>')
        if not sep:
            raise ValueError(name)
        return start + scripts + sep + after
    return decorate
