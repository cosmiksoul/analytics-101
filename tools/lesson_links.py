"""Проверка и вёрстка связей. Адреса и заголовки берём из текущей программы."""
import json
from html import escape
from pathlib import Path


class LessonLinks:
    def __init__(self, course):
        path = Path(__file__).resolve().parents[1] / 'engine' / 'lesson-links.json'
        self.links = json.loads(path.read_text(encoding='utf8'))
        self.pages = {p['id']: p for b in course['blocks'] for t in b['topics']
                      for p in t['pages'] if p.get('file')}
        self.check()

    def check(self):
        for pid, row in self.links.items():
            targets = row['before'] + row['after']
            if (pid not in self.pages or not row['after'] or pid in targets
                    or len(set(targets)) != len(targets) or set(targets) - self.pages.keys()):
                raise ValueError(f'Некорректные связи урока {pid}: {targets}')
        # Для приложений взаимные переходы полезны, для предварительного чтения циклы недопустимы.
        seen = set()

        def visit(pid, trail):
            if pid in trail:
                raise ValueError(f'Цикл в подготовке: {trail} → {pid}')
            if pid not in seen:
                for other in self.links.get(pid, {}).get('before', []):
                    visit(other, trail + [pid])
                seen.add(pid)

        for pid in self.links:
            visit(pid, [])

    def link(self, pid, *, consult=False):
        p = self.pages[pid]
        module = pid.split('-')[0].upper()
        badge = ' · на выбор' if p.get('optional') else ''
        suffix = '?from=context' if consult else ''
        return (f'<a href="{escape(p["file"])}.html{suffix}"><span>{module} {p["num"]}{badge}</span>'
                f'{escape(p["title"])}</a>')

    def place(self, pid, article):
        if pid not in self.links:
            return article
        before, after = (self.links[pid][k] for k in ('before', 'after'))
        if before:
            guide = ('<details class="read-links prepare"><summary>Что пригодится перед чтением'
                     f'<small>{len(before)}</small></summary><div>'
                     + ''.join(self.link(target, consult=True) for target in before) + '</div></details>')
            article = article.replace('<section data-sec="idea"', guide + '\n<section data-sec="idea"', 1)
        more = ('<aside class="read-links apply"><b>Где это пригодится</b><div>'
                + ''.join(map(self.link, after)) + '</div></aside>')
        # Вне секций урока, чтобы служебные ссылки не попадали в Markdown и ИИ-подсказки.
        return article.replace('<section data-sec="glossary"', more + '\n<section data-sec="glossary"', 1)
