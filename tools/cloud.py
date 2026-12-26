"""Add first-party sync to the served site. Standalone/offline HTML stays self-contained."""
import json
import os
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / 'engine' / 'sync'
DEFAULT = 'https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/course-sync'


def prepare(site, course, paths, labs):
    url = os.environ.get('A101_SYNC_URL', DEFAULT)
    if not url:
        return lambda name, text: text
    if not re.fullmatch(r'https://[a-z0-9]+\.supabase\.co/functions/v1/course-sync|http://127\.0\.0\.1:\d+/[\w/-]+', url):
        raise ValueError('Некорректный адрес A101_SYNC_URL')
    config = dict(url=url, paths=paths, labs=labs,
                  files={p['id']: p['file'] for b in course['blocks'] for t in b['topics']
                         for p in t['pages'] if p.get('file')})
    bundle = '\n'.join((ENGINE / name).read_text('utf8') for name in ['model.js', 'account.js', 'client.js'])
    end = 'startCourseSync(' + json.dumps(config, separators=(',', ':')) + ');\n})();\n'
    (site / 'course-sync.js').write_text("(()=>{\n'use strict';\n" + bundle + end, 'utf8')
    css = (ENGINE / 'account.css').read_text('utf8')
    def decorate(name, html):
        if name in ('404.html', 'license.html', 'privacy.html', 'curators.html', 'notebooks.html', 'survey.html') or not name.endswith('.html'):
            return html
        if name == 'personal.html':
            html = html.replace('</head>', '<style>\n' + css + '\n</style>\n</head>', 1)
        start, sep, after = html.rpartition('</body>')
        if not sep:
            raise ValueError(name)
        return start + '<script src="course-sync.js" defer></script>\n' + sep + after
    return decorate
