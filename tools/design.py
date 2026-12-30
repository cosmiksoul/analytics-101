"""Общее оформление сайта. Содержимое урока и автономный HTML собирает build.py."""
from html import escape
from pathlib import Path
import shutil

ASSETS = Path(__file__).resolve().parents[1] / 'engine' / 'design'
NAMES = {'da': 'Анализ данных', 'bi': 'Визуализация данных и BI',
         'de': 'Инженерия данных', 'ml': 'Машинное обучение', 'ai': 'AI-инженерия',
         'team': 'Аналитик в команде'}
NAV = ('<course-nav><a href="index.html">Аналитика 101</a> · '
       '<a href="course.html">Оглавление</a> · <a href="personal.html">Моё обучение</a></course-nav>\n')
FOOT = ('<nav class="endNav" aria-label="Навигация по курсу"><div><a href="index.html">Аналитика 101</a>'
        '<a href="index.html#program">Программа</a><a href="index.html#faq">О курсе</a>'
        '<a href="course.html">Оглавление</a></div></nav>')
SURVEY_INVITE = (
    '<div class="survey-invite" hidden><a href="survey.html">'
    '<svg class="survey-paper" viewBox="0 0 42 40" aria-hidden="true" fill="none" stroke="currentColor" '
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
    '<g transform="rotate(-8 17 20)"><rect x="4" y="5" width="27" height="31" rx="4" fill="var(--bg)"/>'
    '<path d="M10 12h13m-13 7 2 2 4-5m3 4h6m-15 7 2 2 4-5m3 4h4"/></g>'
    '<path d="M36 8l5 4-14 17-6 2 1-6z" fill="#ffb553" stroke="#432f23" stroke-width="1.5"/>'
    '<path d="m22 25 5 4m5-16 5 4" stroke="#432f23" stroke-width="1.5"/></svg>'
    '<span class="survey-prompt"><strong>Помогите улучшить учебник</strong>'
    '<span>Пройти опрос · 2 минуты</span></span><i data-icon="right"></i></a>'
    '<button type="button" class="survey-dismiss" aria-label="Скрыть приглашение к опросу" '
    'title="Больше не показывать приглашение в этом браузере"><i data-icon="close"></i></button></div>'
)


def short_name(block):
    # В компактных списках сохраняем привычные сокращения BI и ML.
    if block['key'] in ('da', 'de'):
        return NAMES[block['key']]
    return block['name']


def install(folder):
    shutil.copytree(ASSETS, folder / 'design', dirs_exist_ok=True)


def head(screen):
    styles = ['font', 'shared']
    if screen == 'home':
        styles.extend(['home', 'join'])
    styles += [screen] if screen in ('curators', 'outcomes', 'notebooks', 'survey', 'start') else ['pages', 'reading', 'responsive']
    if screen == 'practice':
        styles.append('practice-hub')
    scripts = ['nav']
    if screen in ('home', 'practice', 'paths', 'review', 'personal', 'sql', 'ltv', 'cases', 'map', 'start'):
        scripts.append('drawings')
    if screen == 'download':
        styles.append('download')
    if screen in ('home', 'download'):
        scripts.append('book')
    deferred = ['pages', 'join'] if screen == 'home' else ['pages']
    if screen == 'start':
        deferred.extend(['profile-catalog', 'start'])
    elif screen not in ('404', 'license', 'badge'):
        styles.append('awards')
        (scripts if screen == 'personal' else deferred).append('badges')
    if screen == 'personal':
        styles.extend(['collection', 'workspace'])
        deferred.append('avatars')
    if screen == 'badge':
        styles = ['font', 'shared', 'badge-page']
        deferred = []
    if screen == 'profile':
        styles = ['font', 'shared', 'collection', 'profile']
        deferred = ['profile-catalog', 'avatars', 'profile']
    if screen in ('home', 'personal', 'lesson', 'badge'):
        styles.append('share')
        deferred.append('share')
    return ('<script>try{if(localStorage.getItem("a101-theme")==="dark")'
            'document.documentElement.dataset.theme="dark"}catch{}</script>\n'
            + ''.join(f'<link rel="stylesheet" href="design/{s}.css">\n' for s in styles)
            + ''.join(f'<script src="design/{s}.js"></script>\n' for s in scripts)
            + ''.join(f'<script src="design/{s}.js" defer></script>\n' for s in deferred))


def intro(screen, header):
    return ('<div class="introBand"><div class="introBand-in"><div>' + header + '</div>'
            f'<div class="chapterArt" data-figure="{screen}"></div></div></div>\n')


def practice_nav(screen, labs):
    tabs = [('practice', 'Вся практика', None), ('sql', 'SQL в Warpbook', len(labs['sql'])),
            ('ltv', 'LTV', len(labs['ltv'])), ('cases', 'Кейсы', len(labs['cases']))]
    links = []
    for key, title, size in tabs:
        current = ' aria-current="page"' if key == screen else ''
        badge = f'<span>{size}</span>' if size else ''
        links.append(f'<a href="{key}.html"{current}>{title}{badge}</a>')
    return '<nav class="labSwitch" aria-label="Практика">' + ''.join(links) + '</nav>'


def curator_invite(block, topic=None, page=None):
    """Куратор модуля или главы уже закреплён за всеми входящими в них уроками."""
    if any(item and item.get('curator') for item in (block, topic, page)):
        return ''
    url = f'curators.html?module={block["key"]}'
    title = 'Стать куратором<span class="curator-scope"> модуля</span>'
    anchor = arrow = ''
    if topic:
        url += f'&chapter={topic["n"]}'
        title = f'Стать куратором главы «{escape(topic["name"])}»'
        anchor = ' id="curators"'
        arrow = '<i data-icon="right"></i>'
    return (f'<a{anchor} class="curator-link" href="{escape(url)}"><i data-icon="user"></i>'
            f'<span>{title}</span>{arrow}</a>')


def lesson(text, block, topic, page, fonts):
    """Точки вставки определены в engine/shell.html. Автономным урокам общие файлы не нужны."""
    key = block['key']
    name = escape(NAMES.get(key, block['name']))
    module_url = f'team.html#ch{int(topic["n"])}' if key == 'team' else f'course.html#{key}'
    header = (f'<div class="lesson-overline"><a href="{module_url}">{name}</a>'
              f'<span> / </span><span>{escape(topic["name"])}</span><b>Урок {page["num"]}</b>'
              f'<button type="button" class="quickMark" data-mark="{page["id"]}" '
              'aria-label="В закладки" aria-pressed="false"><i data-icon="saved"></i></button></div>')
    label = (f'<a class="sideHead" href="course.html#{key}"><i data-volume="{key}"></i>'
             f'<span>{name}</span></a>')
    slots = {
        '<body>': '<body data-screen="lesson">' + NAV,
        '</head>': head('lesson') + f'<link rel="alternate" type="text/markdown" href="agents/lessons/{page["id"]}.md">\n</head>',
        '<!--site-module-->': label,
        '<!--site-survey-->': SURVEY_INVITE,
        '<footer class="rights">': curator_invite(block, topic, page) + '<footer class="rights">',
        '<!--site-lesson-->': header,
        '<!--site-toc-->': f'<a class="all-chapters" href="course.html#{key}"><i data-icon="list"></i> Оглавление</a>',
    }
    text = text.replace(fonts, '', 1).replace('data-theme="dark"', 'data-theme="light"', 1)
    for slot, markup in slots.items():
        if slot not in text:
            raise ValueError(f'{page["id"]}: нет {slot}, запустите python build.py --all')
        text = text.replace(slot, markup, 1)
    return text
